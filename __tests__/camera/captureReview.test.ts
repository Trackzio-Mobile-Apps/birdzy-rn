import {
  appendCaptureImage,
  MAX_CAPTURE_IMAGES,
} from "../../src/features/camera/captureReview";
import { MAX_REVIEW_PHOTOS } from "../../src/features/camera/components/CapturePhotoReview";
import { MAX_CAMERA_IDENTIFY_IMAGES } from "../../src/features/camera/utils/identificationLimitDisplay";
const photo = (id: string) => ({
  uri: id,
  previewUri: id,
  fileName: `${id}.jpg`,
  type: "image/jpeg",
});
it("caps identify at one image everywhere (multi-image flow is commented out)", () => {
  expect(MAX_CAPTURE_IMAGES).toBe(1);
  expect(MAX_REVIEW_PHOTOS).toBe(1);
  expect(MAX_CAMERA_IDENTIFY_IMAGES).toBe(1);
});
it("replaces the previous photo when a new crop is confirmed", () => {
  const first = photo("one"),
    second = photo("two");
  expect(appendCaptureImage([], first)).toEqual([first]);
  expect(appendCaptureImage([first], second)).toEqual([second]);
});
it("never keeps more than one photo", () => {
  const original = [photo("one"), photo("two")],
    third = photo("three");
  expect(appendCaptureImage(original, third)).toEqual([third]);
  expect(original.map((p) => p.uri)).toEqual(["one", "two"]);
});
it("does not duplicate a repeated pending-crop effect", () => {
  const original = [photo("one")];
  expect(appendCaptureImage(original, original[0])).toBe(original);
});
