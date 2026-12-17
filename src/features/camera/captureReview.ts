import type { CroppedImageObject } from "./cropImageAndReturnObject";

/**
 * Birdzy identify is currently single-image (same as Shroomzy).
 * Multi-image flow (up to two photos) is preserved in comments — restore it by
 * switching back to 2 here and in `MAX_CAMERA_IDENTIFY_IMAGES` /
 * `MAX_REVIEW_PHOTOS`, and uncommenting the marked "multi-image" blocks.
 */
export const MAX_CAPTURE_IMAGES = 1;
// multi-image: export const MAX_CAPTURE_IMAGES = 2;

export function appendCaptureImage(
  images: CroppedImageObject[],
  image: CroppedImageObject
): CroppedImageObject[] {
  if (images.some((existing) => existing.uri === image.uri)) return images;
  // Single image: a newly confirmed crop replaces any previous selection.
  return [image].slice(0, MAX_CAPTURE_IMAGES);
  // multi-image:
  // return images.length < MAX_CAPTURE_IMAGES
  //   ? [...images, image]
  //   : [images[0], image];
}
