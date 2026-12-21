export const SOUND_CROP_DURATIONS = [10, 15, 25] as const;
export type SoundCropDuration = (typeof SOUND_CROP_DURATIONS)[number];

/** Shortest allowed crop / identify window (also the library re-crop floor). */
export const MIN_SOUND_CROP_SECONDS = SOUND_CROP_DURATIONS[0];

/** Longest crop chip / max identify clip sent to the backend. */
export const MAX_SOUND_CROP_SECONDS =
  SOUND_CROP_DURATIONS[SOUND_CROP_DURATIONS.length - 1];

export function clampSoundCropStart(
  startSec: number,
  windowSec: number,
  totalSec: number
): number {
  const window = Math.min(Math.max(windowSec, 0), Math.max(totalSec, 0));
  const maxStart = Math.max(0, totalSec - window);
  return Math.min(Math.max(startSec, 0), maxStart);
}

/**
 * Resolve a chip window against source duration.
 * When the source is at least the lower limit, never emit a window shorter than
 * that limit (covers re-cropping an already-cropped 10/15/25s library clip).
 */
export function resolveSoundCropWindow(
  chipSec: SoundCropDuration,
  totalSec: number,
  startSec = 0
): { startSec: number; windowSec: number } {
  const total = Math.max(totalSec, 0);
  let windowSec = Math.min(chipSec, total, MAX_SOUND_CROP_SECONDS);
  if (total >= MIN_SOUND_CROP_SECONDS && windowSec < MIN_SOUND_CROP_SECONDS) {
    windowSec = MIN_SOUND_CROP_SECONDS;
  }
  return {
    startSec: clampSoundCropStart(startSec, windowSec, total),
    windowSec,
  };
}

export function isSoundCropChipAvailable(
  chipSec: SoundCropDuration,
  totalSec: number
): boolean {
  return totalSec >= chipSec && chipSec >= MIN_SOUND_CROP_SECONDS;
}

/** Library / identify crop entry requires at least the shortest chip. */
export function canOpenSoundCrop(totalSec: number): boolean {
  return totalSec >= MIN_SOUND_CROP_SECONDS;
}

export function formatSoundHms(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

export function formatSoundClipLabel(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}s`;
}

export function formatSoundMmSs(seconds: number): string {
  return formatSoundClipLabel(seconds).replace(/s$/, "");
}

export function formatSoundStamp(date: Date): string {
  const month = date.toLocaleString("en-US", { month: "short" });
  const day = date.getDate();
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${month} ${day}, ${hh}:${mm}`;
}

export function isFullSoundCrop(windowSec: number, totalSec: number): boolean {
  return windowSec >= Math.max(totalSec, 0) - 0.05;
}

export function defaultSoundCropChip(
  totalSec: number
): SoundCropDuration | null {
  return (
    SOUND_CROP_DURATIONS.find((chip) =>
      isSoundCropChipAvailable(chip, totalSec)
    ) ?? null
  );
}

export function formatSoundCropActionLabel(
  windowSec: number,
  totalSec: number,
  fullPrefix: string,
  croppedPrefix: string
): string {
  const usingFull = isFullSoundCrop(windowSec, totalSec);
  const label = formatSoundClipLabel(usingFull ? totalSec : windowSec);
  return usingFull ? `${fullPrefix} ${label}` : `${croppedPrefix} ${label}`;
}
