import {
  deleteGalleryRecording,
  loadGalleryRecordingNote,
  renameGalleryRecording,
  updateGalleryRecordingNote,
} from "../../src/features/discovery/utils/audioGalleryActions";
import { mushroomSpecimenService } from "../../src/services/specimen/mushroomSpecimen.service";
import type { BirdGalleryAudioFile } from "../../src/services/api/features/bird.api.types";
jest.mock("../../src/services/specimen/mushroomSpecimen.service", () => ({
  mushroomSpecimenService: {
    getSpecimenDetails: jest.fn(),
    updateSpecimen: jest.fn(),
    deleteSpecimen: jest.fn(),
  },
}));
const file: BirdGalleryAudioFile = {
  fileId: "audio-1",
  filetype: "audio",
  url: "https://audio/one.wav",
  specimen: { specimenId: "bird-1", scientificName: "Bird" },
};
beforeEach(() => jest.clearAllMocks());
it("removes only the selected recording while preserving the bird and other recordings", async () => {
  jest.mocked(mushroomSpecimenService.getSpecimenDetails).mockResolvedValue({
    userCapturedSounds: [file.url, "https://audio/two.wav"],
  } as never);
  await deleteGalleryRecording(file);
  expect(mushroomSpecimenService.updateSpecimen).toHaveBeenCalledWith(
    "bird-1",
    { userCapturedSounds: ["https://audio/two.wav"] }
  );
  expect(mushroomSpecimenService.deleteSpecimen).not.toHaveBeenCalled();
});
it("keeps a recording when the server rejects deletion", async () => {
  jest
    .mocked(mushroomSpecimenService.getSpecimenDetails)
    .mockResolvedValue({ userCapturedSounds: [file.url] } as never);
  jest
    .mocked(mushroomSpecimenService.updateSpecimen)
    .mockRejectedValueOnce(new Error("Offline"));
  await expect(deleteGalleryRecording(file)).rejects.toThrow("Offline");
});
it("rejects stale or ownerless rows instead of claiming a deletion", async () => {
  await expect(
    deleteGalleryRecording({ ...file, specimen: null })
  ).rejects.toThrow("saved reference");
  jest
    .mocked(mushroomSpecimenService.getSpecimenDetails)
    .mockResolvedValue({ userCapturedSounds: [] } as never);
  await expect(deleteGalleryRecording(file)).rejects.toThrow("changed");
  expect(mushroomSpecimenService.updateSpecimen).not.toHaveBeenCalled();
});
it("persists an unknown recording name", async () => {
  await renameGalleryRecording(file, "  Backyard song  ");
  expect(mushroomSpecimenService.updateSpecimen).toHaveBeenCalledWith(
    "bird-1",
    { commonName: "Backyard song" }
  );
});
it("loads and saves an unknown recording note", async () => {
  jest
    .mocked(mushroomSpecimenService.getSpecimenDetails)
    .mockResolvedValue({ comment: "Heard at dusk" } as never);
  await expect(loadGalleryRecordingNote(file)).resolves.toBe("Heard at dusk");
  await updateGalleryRecordingNote(file, "  Near the pond  ");
  expect(mushroomSpecimenService.updateSpecimen).toHaveBeenCalledWith(
    "bird-1",
    { comment: "Near the pond" }
  );
});
