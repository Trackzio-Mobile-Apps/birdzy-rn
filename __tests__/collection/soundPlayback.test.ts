jest.mock("react-native-audio-recorder-player", () => {
  const player = {
    startPlayer: jest.fn().mockResolvedValue("ok"),
    stopPlayer: jest.fn().mockResolvedValue("ok"),
    setVolume: jest.fn().mockResolvedValue("ok"),
    addPlayBackListener: jest.fn(),
    removePlayBackListener: jest.fn(),
    addPlaybackEndListener: jest.fn(),
    removePlaybackEndListener: jest.fn(),
    mmss: jest.fn((secs: number) => String(secs)),
  };
  return {
    __esModule: true,
    default: player,
    ...player,
  };
});

jest.mock("react-native-fs", () => ({
  CachesDirectoryPath: "/tmp",
  exists: jest.fn().mockResolvedValue(true),
  stat: jest.fn().mockResolvedValue({ size: 4096 }),
  unlink: jest.fn().mockResolvedValue(undefined),
  downloadFile: jest.fn(() => ({ promise: Promise.resolve({ statusCode: 200 }) })),
}));

jest.mock("../../src/services/permissions", () => ({
  checkMicrophonePermission: jest.fn(),
  requestMicrophonePermission: jest.fn(),
}));

import AudioRecorderPlayer from "react-native-audio-recorder-player";
import RNFS from "react-native-fs";
import { soundRecordingService } from "../../src/services/audio/soundRecording.service";

const mockPlayer = AudioRecorderPlayer as jest.Mocked<typeof AudioRecorderPlayer>;

describe("sound playback latency", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockPlayer.startPlayer.mockResolvedValue("ok");
    mockPlayer.stopPlayer.mockResolvedValue("ok");
    mockPlayer.setVolume.mockResolvedValue("ok");
    jest.mocked(RNFS.exists).mockReset();
    jest.mocked(RNFS.exists).mockResolvedValue(true);
    jest.mocked(RNFS.stat).mockResolvedValue({ size: 4096 });
    jest.mocked(RNFS.downloadFile).mockImplementation(() => ({
      jobId: 0,
      promise: Promise.resolve({ statusCode: 200 }),
    }));
    await soundRecordingService.stopPlayback();
  });

  it("does not occupy the player probing remote sounds", async () => {
    const sec = await soundRecordingService.probeDurationSec(
      "https://cdn.example/song.mp3"
    );
    expect(sec).toBeUndefined();
    expect(mockPlayer.startPlayer).not.toHaveBeenCalled();
    expect(mockPlayer.stopPlayer).not.toHaveBeenCalled();
  });

  it("plays a cached local sound and restores media volume", async () => {
    await soundRecordingService.play("https://cdn.example/call.mp3");
    expect(mockPlayer.setVolume).toHaveBeenCalledWith(1);
    expect(mockPlayer.stopPlayer).not.toHaveBeenCalled();
    expect(mockPlayer.startPlayer).toHaveBeenCalledTimes(1);
    expect(mockPlayer.startPlayer).toHaveBeenCalledWith(
      expect.stringMatching(/^(file:\/\/)?\/tmp\/bird-audio-.*\.mp3$/)
    );
    expect(RNFS.downloadFile).not.toHaveBeenCalled();
  });

  it("lets a play tap cancel a local duration probe without waiting", async () => {
    let releaseProbe: (value: string) => void = () => {};
    mockPlayer.startPlayer.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          releaseProbe = resolve;
        })
    );

    const probe = soundRecordingService.probeDurationSec("file://clip.m4a");
    for (let i = 0; i < 20 && mockPlayer.startPlayer.mock.calls.length === 0; i += 1) {
      await Promise.resolve();
    }
    expect(mockPlayer.startPlayer).toHaveBeenCalledTimes(1);

    mockPlayer.startPlayer.mockResolvedValue("ok");
    await soundRecordingService.play("https://cdn.example/call.mp3");
    releaseProbe("ok");
    await probe;

    expect(mockPlayer.startPlayer).toHaveBeenLastCalledWith(
      expect.stringMatching(/^(file:\/\/)?\/tmp\/bird-audio-.*\.mp3$/)
    );
  });

  it("downloads an uncached sound before giving the player a local file", async () => {
    jest.mocked(RNFS.exists).mockResolvedValueOnce(false);
    await soundRecordingService.play("https://cdn.example/new-call.wav");
    expect(RNFS.downloadFile).toHaveBeenCalledWith(expect.objectContaining({
      fromUrl: "https://cdn.example/new-call.wav",
      toFile: expect.stringMatching(/bird-audio-.*\.wav$/),
    }));
    expect(mockPlayer.startPlayer).toHaveBeenCalledWith(
      expect.stringMatching(/^(file:\/\/)?\/tmp\/bird-audio-.*\.wav$/)
    );
  });

  it("prefetches remote sounds into the same cache play uses", async () => {
    // miss → download → hit on verify; later play hits cache without re-download
    jest
      .mocked(RNFS.exists)
      .mockResolvedValueOnce(false)
      .mockResolvedValue(true);
    const ok = await soundRecordingService.prefetch(
      "https://cdn.example/prefetch-me.mp3"
    );
    expect(ok).toBe(true);
    expect(RNFS.downloadFile).toHaveBeenCalledTimes(1);

    await soundRecordingService.play("https://cdn.example/prefetch-me.mp3");
    expect(RNFS.downloadFile).toHaveBeenCalledTimes(1);
    expect(mockPlayer.startPlayer).toHaveBeenCalledWith(
      expect.stringMatching(/^(file:\/\/)?\/tmp\/bird-audio-.*\.mp3$/)
    );
  });

  it("shares one download between concurrent prefetch and play", async () => {
    jest
      .mocked(RNFS.exists)
      .mockResolvedValueOnce(false)
      .mockResolvedValue(true);
    let finish!: (value: { statusCode: number }) => void;
    jest.mocked(RNFS.downloadFile).mockReturnValueOnce({
      jobId: 3,
      promise: new Promise((resolve) => {
        finish = resolve;
      }),
    } as ReturnType<typeof RNFS.downloadFile>);

    const prefetch = soundRecordingService.prefetch(
      "https://cdn.example/shared.mp3"
    );
    const play = soundRecordingService.play("https://cdn.example/shared.mp3");
    for (let i = 0; i < 20 && !finish; i += 1) await Promise.resolve();
    finish({ statusCode: 200 });
    await expect(prefetch).resolves.toBe(true);
    await play;
    expect(RNFS.downloadFile).toHaveBeenCalledTimes(1);
    expect(mockPlayer.startPlayer).toHaveBeenCalledTimes(1);
  });

  it("overlaps cache resolve with releasing the previous player", async () => {
    await soundRecordingService.play("https://cdn.example/first.mp3");
    jest.clearAllMocks();
    jest.mocked(RNFS.exists).mockResolvedValue(true);

    let releaseStop!: () => void;
    mockPlayer.stopPlayer.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          releaseStop = () => resolve("ok");
        })
    );

    const next = soundRecordingService.play("https://cdn.example/second.mp3");
    for (let i = 0; i < 20 && !releaseStop; i += 1) await Promise.resolve();
    // Cache lookup can run while stop is still pending.
    expect(RNFS.exists).toHaveBeenCalled();
    releaseStop();
    await next;
    expect(mockPlayer.startPlayer).toHaveBeenCalledTimes(1);
  });

  it("does not start a sound whose download completes after Stop", async () => {
    jest.mocked(RNFS.exists).mockResolvedValueOnce(false);
    let finish!: (value: { statusCode: number }) => void;
    jest.mocked(RNFS.downloadFile).mockReturnValueOnce({
      jobId: 1,
      promise: new Promise(resolve => { finish = resolve; }),
    } as ReturnType<typeof RNFS.downloadFile>);
    const task = soundRecordingService.play("https://cdn.example/pending.mp3");
    for (let i = 0; i < 20 && !finish; i += 1) await Promise.resolve();
    await soundRecordingService.stopPlayback();
    finish({ statusCode: 200 });
    await task;
    expect(mockPlayer.startPlayer).not.toHaveBeenCalled();
  });

  it("does not stream the remote URL when the download fails", async () => {
    jest.mocked(RNFS.exists).mockResolvedValue(false);
    jest.mocked(RNFS.downloadFile).mockReturnValueOnce({
      jobId: 2,
      promise: Promise.resolve({ statusCode: 403, bytesWritten: 0 }),
    } as ReturnType<typeof RNFS.downloadFile>);

    await expect(
      soundRecordingService.play("https://cdn.example/denied.mp3")
    ).rejects.toMatchObject({ name: "SoundPlaybackError" });
    expect(mockPlayer.startPlayer).not.toHaveBeenCalled();
  });

  it("gives up when the native player never starts", async () => {
    jest.useFakeTimers();
    try {
      mockPlayer.startPlayer.mockImplementation(() => new Promise(() => undefined));
      const pending = soundRecordingService.play("https://cdn.example/call.mp3");
      const rejected = expect(pending).rejects.toMatchObject({
        name: "SoundPlaybackError",
      });
      await jest.advanceTimersByTimeAsync(12000);
      await rejected;
      expect(mockPlayer.stopPlayer).toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });
});
