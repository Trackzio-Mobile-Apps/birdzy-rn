jest.mock("../../src/features/camera/cropToCameraFrame", () => ({
  cropToCameraFrame: jest.fn(),
}));
jest.mock("../../src/features/camera/cropImageAndReturnObject", () => ({
  cropImageAndReturnObject: jest.fn(),
}));
jest.mock("../../src/features/camera/interactiveCrop", () => ({
  openInteractiveCropper: jest.fn(),
}));
jest.mock("../../src/services/session/usageLimit.service", () => ({
  canIdentifyPhoto: jest.fn(),
}));
jest.mock("../../src/services/analytics/analytics.service", () => ({
  analyticsService: { logEvent: jest.fn() },
}));
jest.mock("../../src/features/camera/identifyFlowLog", () => ({
  identifyFlowLog: jest.fn(),
}));
import { InteractionManager } from "react-native";
import { submitProcessedImageForIdentify } from "../../src/features/camera/identifyImageFlow";
import { canIdentifyPhoto } from "../../src/services/session/usageLimit.service";
const images = ["one", "two"].map((id) => ({
  uri: `file:///${id}.jpg`,
  previewUri: `file:///${id}.jpg?t=1`,
  fileName: `${id}.jpg`,
  type: "image/jpeg",
  width: 800,
  height: 800,
}));
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest
    .spyOn(InteractionManager, "runAfterInteractions")
    .mockImplementation((callback: any) => {
      callback();
      return { cancel: jest.fn() } as any;
    });
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});
it("submits only the primary image while identify is single-image", async () => {
  const navigation = { navigate: jest.fn() };
  const task = submitProcessedImageForIdentify({
    image: images[0],
    // Ignored in single-image mode (multi-image flow is kept in comments).
    extraImages: images.slice(1),
    displayImage: images[0],
    navigation: navigation as any,
    isPremium: true,
    onLimitReached: jest.fn(),
  });
  await jest.runAllTimersAsync();
  await task;
  expect(navigation.navigate).toHaveBeenCalledTimes(1);
  const [, params] = (navigation.navigate as jest.Mock).mock.calls[0];
  expect(params.image).toEqual({ uri: images[0].uri, width: 800, height: 800 });
  expect(params.images).toBeUndefined();
});
it("checks the free quota once per single-image submission", async () => {
  (canIdentifyPhoto as jest.Mock).mockResolvedValue(false);
  const navigation = { navigate: jest.fn() },
    onLimitReached = jest.fn();
  await submitProcessedImageForIdentify({
    image: images[0],
    navigation: navigation as any,
    isPremium: false,
    onLimitReached,
  });
  expect(canIdentifyPhoto).toHaveBeenCalledTimes(1);
  expect(onLimitReached).toHaveBeenCalledTimes(1);
  expect(navigation.navigate).not.toHaveBeenCalled();
});
