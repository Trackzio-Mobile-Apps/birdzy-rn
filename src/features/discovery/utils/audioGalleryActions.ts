import type { BirdGalleryAudioFile } from "../../../services/api/features/bird.api.types";
import { mushroomSpecimenService } from "../../../services/specimen/mushroomSpecimen.service";

/** Gallery recordings are references on a specimen; there is no gallery DELETE API. */
export async function deleteGalleryRecording(
  file: BirdGalleryAudioFile
): Promise<void> {
  const specimenId = file.specimen?.specimenId;
  if (!specimenId)
    throw new Error(
      "This recording is missing its saved reference. Refresh the library and try again."
    );
  const specimen = await mushroomSpecimenService.getSpecimenDetails(specimenId);
  const sounds = specimen.userCapturedSounds;
  if (!Array.isArray(sounds))
    throw new Error(
      "Could not load the saved recording. Please refresh and try again."
    );
  if (!sounds.includes(file.url))
    throw new Error(
      "This recording has changed. Refresh the library and try again."
    );
  await mushroomSpecimenService.updateSpecimen(specimenId, {
    userCapturedSounds: sounds.filter((url: string) => url !== file.url),
  });
}

export async function renameGalleryRecording(
  file: BirdGalleryAudioFile,
  name: string
): Promise<void> {
  const specimenId = file.specimen?.specimenId;
  if (!specimenId)
    throw new Error(
      "This recording is missing its saved reference. Refresh the library and try again."
    );
  const commonName = name.trim();
  if (!commonName) throw new Error("Enter a recording name.");
  await mushroomSpecimenService.updateSpecimen(specimenId, { commonName });
}

export async function loadGalleryRecordingNote(
  file: BirdGalleryAudioFile
): Promise<string> {
  const specimenId = file.specimen?.specimenId;
  if (!specimenId)
    throw new Error(
      "This recording is missing its saved reference. Refresh the library and try again."
    );
  const specimen = await mushroomSpecimenService.getSpecimenDetails(specimenId);
  return typeof specimen.comment === "string" ? specimen.comment : "";
}

export async function updateGalleryRecordingNote(
  file: BirdGalleryAudioFile,
  note: string
): Promise<void> {
  const specimenId = file.specimen?.specimenId;
  if (!specimenId)
    throw new Error(
      "This recording is missing its saved reference. Refresh the library and try again."
    );
  await mushroomSpecimenService.updateSpecimen(specimenId, {
    comment: note.trim(),
  });
}
