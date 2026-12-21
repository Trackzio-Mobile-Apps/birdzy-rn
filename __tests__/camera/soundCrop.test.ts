import {
  canOpenSoundCrop,
  clampSoundCropStart,
  defaultSoundCropChip,
  formatSoundClipLabel,
  formatSoundCropActionLabel,
  formatSoundHms,
  isSoundCropChipAvailable,
  MIN_SOUND_CROP_SECONDS,
  resolveSoundCropWindow,
} from "../../src/features/camera/utils/soundCrop";

describe("sound crop window", () => {
  it("defaults the 10s window to the start of the recording", () => {
    expect(resolveSoundCropWindow(10, 59)).toEqual({
      startSec: 0,
      windowSec: 10,
    });
  });

  it("keeps a fixed duration while dragging", () => {
    expect(clampSoundCropStart(12, 10, 59)).toBe(12);
    expect(clampSoundCropStart(80, 10, 59)).toBe(49);
    expect(clampSoundCropStart(-4, 10, 59)).toBe(0);
  });

  it("clamps chips longer than the recording without going under 10s when source allows", () => {
    expect(resolveSoundCropWindow(25, 14)).toEqual({
      startSec: 0,
      windowSec: 14,
    });
    expect(isSoundCropChipAvailable(15, 14)).toBe(false);
    expect(isSoundCropChipAvailable(10, 14)).toBe(true);
  });

  it("blocks crop entry under the lower limit and keeps re-crop at least 10s", () => {
    expect(canOpenSoundCrop(8)).toBe(false);
    expect(canOpenSoundCrop(MIN_SOUND_CROP_SECONDS)).toBe(true);
    // Already-cropped 10s library clip: only the 10s chip is available.
    expect(defaultSoundCropChip(10)).toBe(10);
    expect(isSoundCropChipAvailable(15, 10)).toBe(false);
    expect(resolveSoundCropWindow(10, 10)).toEqual({
      startSec: 0,
      windowSec: 10,
    });
    // Already-cropped 15s clip: 10 or 15, never below 10.
    expect(defaultSoundCropChip(15)).toBe(10);
    expect(isSoundCropChipAvailable(25, 15)).toBe(false);
    expect(resolveSoundCropWindow(15, 15)).toEqual({
      startSec: 0,
      windowSec: 15,
    });
  });

  it("formats clocks for the recording pill and crop labels", () => {
    expect(formatSoundHms(14)).toBe("00:00:14");
    expect(formatSoundClipLabel(10)).toBe("00:10s");
    expect(formatSoundClipLabel(59)).toBe("00:59s");
  });

  it("picks the shortest available chip and labels the identify action", () => {
    expect(defaultSoundCropChip(59)).toBe(10);
    expect(defaultSoundCropChip(12)).toBe(10);
    expect(defaultSoundCropChip(8)).toBeNull();
    expect(
      formatSoundCropActionLabel(
        10,
        59,
        "Use full recording",
        "Use cropped-recording"
      )
    ).toBe("Use cropped-recording 00:10s");
    expect(
      formatSoundCropActionLabel(59, 59, "Use full recording", "Use cropped-recording")
    ).toBe("Use full recording 00:59s");
  });
});
