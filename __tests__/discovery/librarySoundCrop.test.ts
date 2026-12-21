jest.mock("react-native-fs", () => ({
  CachesDirectoryPath: "/tmp",
  downloadFile: jest.fn(() => ({
    promise: Promise.resolve({ statusCode: 200 }),
  })),
}));

jest.mock("../../src/services/audio/soundRecording.service", () => ({
  soundRecordingService: {
    getCachedDurationSec: jest.fn(),
    probeDurationSec: jest.fn(),
  },
}));

import { soundRecordingService } from "../../src/services/audio/soundRecording.service";
import { probeLibraryClipForCrop } from "../../src/features/discovery/utils/librarySoundCrop";

describe("probeLibraryClipForCrop", () => {
  beforeEach(() => {
    jest.mocked(soundRecordingService.getCachedDurationSec).mockReset();
    jest.mocked(soundRecordingService.probeDurationSec).mockReset();
  });

  it("rejects clips shorter than 10 seconds", async () => {
    jest.mocked(soundRecordingService.getCachedDurationSec).mockReturnValue(8);
    const result = await probeLibraryClipForCrop("file:///clip.wav");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("too_short");
  });

  it("allows re-crop of an already-cropped 10s+ clip", async () => {
    jest.mocked(soundRecordingService.getCachedDurationSec).mockReturnValue(10);
    const result = await probeLibraryClipForCrop("file:///clip.wav");
    expect(result).toEqual({
      ok: true,
      localUri: "file:///clip.wav",
      durationSec: 10,
    });
  });
});
