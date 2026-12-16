/**
 * Bird sound recording and playback for identify-sound and audio gallery.
 */

import { Platform } from "react-native";
import RNFS from "react-native-fs";
import AudioRecorderPlayer from "react-native-audio-recorder-player";
import {
  checkMicrophonePermission,
  requestMicrophonePermission,
} from "../permissions";

const MAX_RECORDING_SECONDS = 60;
const STOP_PLAYER_TIMEOUT_MS = 250;
const LOCAL_PROBE_TIMEOUT_MS = 2500;
const START_PLAYER_TIMEOUT_MS = 12000;

function soundPlaybackError(message: string): Error {
  const error = new Error(message);
  error.name = "SoundPlaybackError";
  return error;
}

/** Absolute cache files must use the player's file-URI branch on both platforms. */
function toPlayableFileUri(uri: string): string {
  if (uri.startsWith("file://") || uri.startsWith("content://")) return uri;
  if (uri.startsWith("/")) return `file://${uri}`;
  return uri;
}

function isLocalAudioUri(uri: string): boolean {
  return uri.startsWith("file://") || uri.startsWith("/");
}

function isRemoteAudioUri(uri: string): boolean {
  return /^https?:\/\//i.test(uri);
}

function hashString(input: string): string {
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) + hash + input.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}

function inferAudioExtension(uri: string): string {
  const clean = uri.split("?")[0]?.split("#")[0] ?? "";
  const match = clean.match(/\.([a-z0-9]{2,5})$/i);
  const ext = match?.[1]?.toLowerCase();
  if (ext && ["mp3", "m4a", "wav", "aac", "ogg", "mp4", "caf"].includes(ext)) {
    return ext;
  }
  return "mp3";
}

function mediaSeconds(raw: number, asMilliseconds: boolean): number {
  if (!Number.isFinite(raw) || raw < 0) return 0;
  return asMilliseconds ? raw / 1000 : raw;
}

function durationFromMeta(raw: number): number | undefined {
  if (!(raw > 0) || !Number.isFinite(raw)) return undefined;
  const sec = raw > 1000 ? raw / 1000 : raw;
  return sec > 0 ? sec : undefined;
}

export type SoundPlaybackProgress = {
  uri: string;
  positionSec: number;
  durationSec: number;
};

class SoundRecordingService {
  private recordingUri: string | null = null;
  private recordingStartedAt: number | null = null;
  private pausedAt: number | null = null;
  private pausedAccumMs = 0;
  private playbackSession = 0;
  private playerHeld = false;
  private playbackEndHandler: (() => void) | undefined;
  private playbackRange: { startSec: number; endSec: number } | null = null;
  private rangeSeekAttempts = 0;
  private rangeSeekInFlight = false;
  private rangeStopIssued = false;
  private durationCache = new Map<string, number>();
  private durationListeners = new Set<(uri: string, sec: number) => void>();
  private playbackListeners = new Set<
    (progress: SoundPlaybackProgress | null) => void
  >();
  /** Shared remote→cache downloads so prefetch and play do not race. */
  private downloadPromises = new Map<string, Promise<string>>();

  async ensureMicrophonePermission(): Promise<boolean> {
    const current = await checkMicrophonePermission();
    if (current.granted) return true;
    if (current.blocked) return false;
    const requested = await requestMicrophonePermission();
    return requested.granted;
  }

  private buildRecordingPath(): string {
    const ext = Platform.OS === "ios" ? "m4a" : "mp4";
    return `${RNFS.CachesDirectoryPath}/bird-sound-${Date.now()}.${ext}`;
  }

  /** MediaRecorder expects a raw path on Android, not a file:// URI. */
  private toRecordingUri(path: string): string {
    if (path.startsWith("file://")) return path;
    return Platform.OS === "android" ? `file://${path}` : path;
  }

  async startRecording(
    onMetering?: (db: number) => void
  ): Promise<void> {
    const allowed = await this.ensureMicrophonePermission();
    if (!allowed) {
      throw new Error("Microphone permission is required to record bird sounds.");
    }

    const path = this.buildRecordingPath();
    await AudioRecorderPlayer.startRecorder(path, undefined, true);
    this.recordingUri = this.toRecordingUri(path);
    this.recordingStartedAt = Date.now();
    this.pausedAt = null;
    this.pausedAccumMs = 0;
    AudioRecorderPlayer.addRecordBackListener((meta) => {
      const metering =
        typeof meta.currentMetering === "number" ? meta.currentMetering : 0;
      onMetering?.(metering);
    });
  }

  async pauseRecording(): Promise<void> {
    if (this.pausedAt) return;
    await AudioRecorderPlayer.pauseRecorder();
    this.pausedAt = Date.now();
  }

  async resumeRecording(): Promise<void> {
    if (!this.pausedAt) return;
    await AudioRecorderPlayer.resumeRecorder();
    this.pausedAccumMs += Date.now() - this.pausedAt;
    this.pausedAt = null;
  }

  elapsedRecordingSeconds(): number {
    if (!this.recordingStartedAt) return 0;
    const pausedNow = this.pausedAt ? Date.now() - this.pausedAt : 0;
    return Math.max(
      0,
      (Date.now() - this.recordingStartedAt - this.pausedAccumMs - pausedNow) /
        1000
    );
  }

  async stopRecording(): Promise<string> {
    const result = await AudioRecorderPlayer.stopRecorder();
    AudioRecorderPlayer.removeRecordBackListener();

    const validResult =
      typeof result === "string" && isLocalAudioUri(result.trim())
        ? result.trim()
        : null;
    const uri = validResult || this.recordingUri;
    this.recordingUri = null;
    this.recordingStartedAt = null;
    this.pausedAt = null;
    this.pausedAccumMs = 0;

    if (!uri) {
      throw new Error("No recording available.");
    }

    const normalized = uri.startsWith("file://") ? uri : `file://${uri}`;
    return normalized;
  }

  /** Auto-stop when max duration reached; returns uri. */
  async stopRecordingIfOverLimit(): Promise<string | null> {
    if (!this.recordingStartedAt) return null;
    if (this.elapsedRecordingSeconds() < MAX_RECORDING_SECONDS) return null;
    return this.stopRecording();
  }

  get maxRecordingSeconds(): number {
    return MAX_RECORDING_SECONDS;
  }

  getCachedDurationSec(uri: string): number | undefined {
    return this.durationCache.get(uri);
  }

  subscribePlayback(
    listener: (progress: SoundPlaybackProgress | null) => void
  ): () => void {
    this.playbackListeners.add(listener);
    return () => {
      this.playbackListeners.delete(listener);
    };
  }

  subscribeDuration(
    listener: (uri: string, sec: number) => void
  ): () => void {
    this.durationListeners.add(listener);
    return () => {
      this.durationListeners.delete(listener);
    };
  }

  private cachePathForRemote(uri: string): string {
    const ext = inferAudioExtension(uri);
    return `${RNFS.CachesDirectoryPath}/bird-audio-${hashString(uri)}.${ext}`;
  }

  private async ensureCachedRemoteUri(trimmed: string): Promise<string> {
    const localPath = this.cachePathForRemote(trimmed);
    const inFlight = this.downloadPromises.get(trimmed);
    if (inFlight) return inFlight;

    const download = (async () => {
      try {
        if (await RNFS.exists(localPath)) {
          const stat = await RNFS.stat(localPath);
          if (Number(stat.size) > 0) {
            return toPlayableFileUri(localPath);
          }
        }
        const res = await RNFS.downloadFile({
          fromUrl: trimmed,
          toFile: localPath,
        }).promise;
        if (
          res.statusCode >= 200 &&
          res.statusCode < 300 &&
          (await RNFS.exists(localPath))
        ) {
          const stat = await RNFS.stat(localPath);
          if (Number(stat.size) > 0) return toPlayableFileUri(localPath);
        }
        await RNFS.unlink(localPath).catch(() => undefined);
      } catch {
        await RNFS.unlink(localPath).catch(() => undefined);
      }
      // Remote MediaPlayer.prepare() has no app deadline. A failed cache download
      // must surface to the card hook instead of streaming the original URL.
      throw soundPlaybackError("Bird sound could not be downloaded");
    })();

    this.downloadPromises.set(trimmed, download);
    try {
      return await download;
    } finally {
      if (this.downloadPromises.get(trimmed) === download) {
        this.downloadPromises.delete(trimmed);
      }
    }
  }

  private async resolvePlayableUri(uri: string): Promise<string> {
    const trimmed = uri.trim();
    if (!isRemoteAudioUri(trimmed)) return toPlayableFileUri(trimmed);
    return this.ensureCachedRemoteUri(trimmed);
  }

  /**
   * Warm the disk cache for remote bird sounds so the first tap can start
   * without waiting on a full download. Local URIs are no-ops.
   */
  async prefetch(uri: string): Promise<boolean> {
    const trimmed = uri?.trim();
    if (!trimmed) return false;
    if (!isRemoteAudioUri(trimmed)) return true;
    try {
      await this.ensureCachedRemoteUri(trimmed);
      return true;
    } catch {
      return false;
    }
  }

  /** Fire-and-forget prefetch for the first N remote URLs (details / catalogue). */
  prefetchMany(uris: string[], limit = 4): void {
    const seen = new Set<string>();
    let queued = 0;
    for (const uri of uris) {
      if (queued >= limit) break;
      const trimmed = typeof uri === "string" ? uri.trim() : "";
      if (!trimmed || seen.has(trimmed) || !isRemoteAudioUri(trimmed)) continue;
      seen.add(trimmed);
      queued += 1;
      void this.prefetch(trimmed);
    }
  }

  private startPlayerOrThrow(uri: string): Promise<string> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(soundPlaybackError("Bird sound did not start"));
      }, START_PLAYER_TIMEOUT_MS);
    });
    return Promise.race([AudioRecorderPlayer.startPlayer(uri), timeout]).finally(
      () => {
        if (timer) clearTimeout(timer);
      }
    );
  }

  async play(
    uri: string,
    options?: { onEnd?: () => void; startSec?: number; endSec?: number }
  ): Promise<void> {
    const session = ++this.playbackSession;
    this.playbackEndHandler = options?.onEnd;
    const startSec = Math.max(0, options?.startSec ?? 0);
    const endSec = options?.endSec;
    this.playbackRange =
      endSec != null && endSec > startSec + 0.05
        ? { startSec, endSec }
        : null;
    this.rangeSeekAttempts = 0;
    this.rangeSeekInFlight = false;
    this.rangeStopIssued = false;
    // Overlap cache download with stopping the previous clip so a switch
    // does not wait for release then download serially.
    const release = this.playerHeld
      ? this.releasePlayer()
      : Promise.resolve();
    const playableUriPromise = this.resolvePlayableUri(uri);
    await release;
    if (session !== this.playbackSession) return;
    const playableUri = await playableUriPromise;
    if (session !== this.playbackSession) return;
    this.playerHeld = true;
    try {
      await this.startPlayerOrThrow(playableUri);
      try {
        await AudioRecorderPlayer.setVolume(1);
      } catch {
        // native volume restore is best-effort
      }
      try {
        AudioRecorderPlayer.setSubscriptionDuration(0.1);
      } catch {
        // progress interval is best-effort; playback still starts
      }
      if (this.playbackRange) {
        if (this.playbackRange.startSec > 0.05) {
          await this.seekPlaybackRange(this.playbackRange.startSec);
        }
      }
    } catch (error) {
      if (session === this.playbackSession) {
        this.playerHeld = false;
        // A timed-out or rejected start can still begin after the card has given up.
        void AudioRecorderPlayer.stopPlayer().catch(() => undefined);
      }
      throw error;
    }
    if (session !== this.playbackSession) return;
    this.attachPlaybackListeners(uri, session);
  }

  async stopPlayback(): Promise<void> {
    this.playbackSession += 1;
    this.playbackEndHandler = undefined;
    this.playbackRange = null;
    this.rangeSeekInFlight = false;
    this.rangeStopIssued = false;
    this.emitPlayback(null);
    if (!this.playerHeld) {
      this.clearPlaybackListeners();
      return;
    }
    this.playerHeld = false;
    await this.releasePlayer();
  }

  /**
   * Local files only. Remote URLs used to occupy the shared player at volume 0
   * (up to 12s), which delayed tap-to-play.
   */
  async probeDurationSec(uri: string): Promise<number | undefined> {
    const trimmed = uri?.trim();
    if (!trimmed) return undefined;
    const cached = this.durationCache.get(trimmed);
    if (cached != null) return cached;
    if (!isLocalAudioUri(trimmed) || this.playerHeld) return undefined;

    const session = this.playbackSession;
    try {
      this.playerHeld = true;
      await AudioRecorderPlayer.setVolume(0);
      if (session !== this.playbackSession) return undefined;
      await AudioRecorderPlayer.startPlayer(trimmed);
      if (session !== this.playbackSession) return undefined;

      const durationSec = await new Promise<number | undefined>((resolve) => {
        let settled = false;
        const finish = (value?: number) => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          resolve(value);
        };
        const timeout = setTimeout(() => finish(undefined), LOCAL_PROBE_TIMEOUT_MS);
        AudioRecorderPlayer.addPlayBackListener((meta) => {
          const sec = durationFromMeta(meta.duration);
          if (sec != null) finish(sec);
        });
      });

      if (session !== this.playbackSession) return durationSec;
      this.clearPlaybackListeners();
      try {
        await AudioRecorderPlayer.stopPlayer();
        await AudioRecorderPlayer.setVolume(1);
      } catch {
        // ignore cleanup errors
      }
      this.playerHeld = false;
      if (durationSec != null) this.rememberDuration(trimmed, durationSec);
      return durationSec;
    } catch {
      if (session === this.playbackSession) {
        this.playerHeld = false;
        this.clearPlaybackListeners();
        try {
          await AudioRecorderPlayer.stopPlayer();
          await AudioRecorderPlayer.setVolume(1);
        } catch {
          // ignore cleanup errors
        }
      }
      return undefined;
    }
  }

  mmss(seconds: number): string {
    return AudioRecorderPlayer.mmss(Math.max(0, Math.floor(seconds)));
  }

  private emitPlayback(progress: SoundPlaybackProgress | null) {
    this.playbackListeners.forEach((listener) => listener(progress));
  }

  private rememberDuration(uri: string, sec: number) {
    this.durationCache.set(uri, sec);
    this.durationListeners.forEach((listener) => listener(uri, sec));
  }

  private attachPlaybackListeners(uri: string, session: number) {
    this.clearPlaybackListeners();
    AudioRecorderPlayer.addPlayBackListener((meta) => {
      if (session !== this.playbackSession) return;
      const durationRaw = Number(meta.duration) || 0;
      const positionRaw = Number(meta.currentPosition) || 0;
      if (durationRaw <= 0) return;
      const asMilliseconds = durationRaw > 1000 || positionRaw > 1000;
      const durationSec =
        durationRaw > 0
          ? mediaSeconds(durationRaw, asMilliseconds)
          : undefined;
      const positionSec = mediaSeconds(positionRaw, asMilliseconds);
      if (durationSec != null && durationSec > 0 && !this.durationCache.has(uri)) {
        this.rememberDuration(uri, durationSec);
      }
      const range = this.playbackRange;
      if (range) {
        if (
          positionSec + 0.25 < range.startSec &&
          this.rangeSeekAttempts < 3 &&
          !this.rangeSeekInFlight
        ) {
          this.rangeSeekAttempts += 1;
          void this.seekPlaybackRange(range.startSec);
          return;
        }
        if (!this.rangeStopIssued && positionSec >= range.endSec - 0.05) {
          this.rangeStopIssued = true;
          const onEnd = this.playbackEndHandler;
          void this.stopPlayback().then(() => onEnd?.());
          return;
        }
      }
      this.emitPlayback({
        uri,
        positionSec,
        durationSec:
          durationSec && durationSec > 0
            ? durationSec
            : this.durationCache.get(uri) ?? 0,
      });
    });
    AudioRecorderPlayer.addPlaybackEndListener(() => {
      if (session !== this.playbackSession) return;
      this.playerHeld = false;
      this.clearPlaybackListeners();
      this.emitPlayback(null);
      const onEnd = this.playbackEndHandler;
      this.playbackEndHandler = undefined;
      onEnd?.();
    });
  }

  private async seekPlaybackRange(startSec: number): Promise<void> {
    if (this.rangeSeekInFlight) return;
    this.rangeSeekInFlight = true;
    try {
      await AudioRecorderPlayer.seekToPlayer(Math.round(startSec * 1000));
    } catch {
      // listener retries until the playhead reaches the selection
    } finally {
      this.rangeSeekInFlight = false;
    }
  }

  private clearPlaybackListeners() {
    AudioRecorderPlayer.removePlayBackListener();
    AudioRecorderPlayer.removePlaybackEndListener();
  }

  private async releasePlayer(): Promise<void> {
    this.clearPlaybackListeners();
    try {
      await Promise.race([
        AudioRecorderPlayer.stopPlayer(),
        new Promise<void>((resolve) =>
          setTimeout(resolve, STOP_PLAYER_TIMEOUT_MS)
        ),
      ]);
    } catch {
      // native stop can reject when nothing is playing
    }
  }
}

export const soundRecordingService = new SoundRecordingService();
