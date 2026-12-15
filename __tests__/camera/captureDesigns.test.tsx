jest.mock(
  "../../src/assets/capture-figma/review-frame.svg",
  () => "review-frame"
);
jest.mock(
  "../../src/assets/capture-figma/thumb-remove.svg",
  () => "thumb-remove"
);
jest.mock(
  "../../src/assets/capture-figma/thumb-remove-dark.svg",
  () => "thumb-remove-dark"
);
jest.mock("../../src/assets/capture-figma/back.svg", () => "back");
jest.mock("../../src/assets/capture-figma/retake.svg", () => "retake");
jest.mock("../../src/assets/capture-figma/rotate.svg", () => "rotate");
jest.mock("../../src/assets/capture-figma/frame.svg", () => "frame");
jest.mock("../../src/assets/capture-figma/confirm.svg", () => "confirm");
jest.mock("../../src/assets/capture-figma/tick.svg", () => "tick");
jest.mock(
  "../../src/assets/capture-figma/confirm-dark.svg",
  () => "confirm-dark"
);
jest.mock("../../src/assets/capture-figma/tick-dark.svg", () => "tick-dark");
jest.mock("../../src/assets/capture-figma/close.svg", () => "close");
jest.mock("../../src/assets/capture-figma/close-dark.svg", () => "close-dark");
jest.mock("../../src/assets/capture-figma/remove.svg", () => "remove");
jest.mock(
  "../../src/assets/capture-figma/remove-dark.svg",
  () => "remove-dark"
);
import React from "react";
import { act, create, ReactTestRenderer } from "react-test-renderer";
import { StyleSheet } from "react-native";
import { CapturePhotoReview } from "../../src/features/camera/components/CapturePhotoReview";
import { CaptureCloserPhotoModal } from "../../src/features/camera/components/CaptureCloserPhotoModal";
let mockDark = false;
jest.mock("@react-navigation/native", () => ({ useFocusEffect: jest.fn() }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34 }),
}));
jest.mock("../../src/hooks/useTheme", () => ({
  useIsDark: () => mockDark,
  useTheme: () => ({
    colors: {
      surfacePrimary: mockDark ? "#111111" : "#FFFFFF",
      textPrimary: mockDark ? "#FFFFFF" : "#111111",
      textSecondary: mockDark ? "#D1D1D1" : "#5D5D5D",
    },
  }),
}));
jest.mock("../../src/molecules/Modal/Modal", () => ({
  Modal: (props: any) =>
    require("react").createElement(require("react-native").View, props),
}));
const images = [
  {
    uri: "file:///first.jpg",
    previewUri: "file:///first.jpg",
    captureKey: "first",
    fileName: "first.jpg",
    type: "image/jpeg",
  },
  {
    uri: "file:///second.jpg",
    previewUri: "file:///second.jpg",
    captureKey: "second",
    fileName: "second.jpg",
    type: "image/jpeg",
  },
];
let tree: ReactTestRenderer;
afterEach(async () => {
  await act(async () => tree?.unmount());
  mockDark = false;
});
it("retains distinct photo-removal, retake and identification actions", async () => {
  const onRemove = jest.fn(),
    onRetake = jest.fn(),
    onAddAnother = jest.fn(),
    onIdentify = jest.fn(),
    onBack = jest.fn();
  await act(async () => {
    tree = create(
      <CapturePhotoReview
        images={images}
        {...{ onRemove, onRetake, onAddAnother, onIdentify, onBack }}
      />
    );
  });
  expect(
    tree.root.findByProps({ accessibilityLabel: "Selected bird photo 1" }).props
      .source.uri
  ).toBe(images[0].uri);
  expect(
    tree.root.findByProps({ accessibilityLabel: "Selected bird photo 2" }).props
      .source.uri
  ).toBe(images[1].uri);
  await act(async () =>
    tree.root
      .findByProps({ accessibilityLabel: "Remove photo 2" })
      .props.onPress()
  );
  expect(onRemove).toHaveBeenCalledWith(1);
  await act(async () =>
    tree.root
      .findByProps({ accessibilityLabel: "Retake photos" })
      .props.onPress()
  );
  await act(async () =>
    tree.root
      .findByProps({ accessibilityLabel: "Identify Bird" })
      .props.onPress()
  );
  expect(onRetake).toHaveBeenCalledTimes(1);
  expect(onAddAnother).not.toHaveBeenCalled();
  expect(onIdentify).toHaveBeenCalledTimes(1);
});
it.each([false, true])(
  "uses the themed popup, 60%% backdrop and two dismiss controls (dark=%s)",
  async (dark) => {
    mockDark = dark;
    const onClose = jest.fn(),
      onShow = jest.fn();
    await act(async () => {
      tree = create(
        <CaptureCloserPhotoModal visible onClose={onClose} onShow={onShow} />
      );
    });
    const modal = tree.root.findByProps({ backdropColor: "rgba(0,0,0,0.6)" });
    expect(StyleSheet.flatten(modal.props.contentStyle).backgroundColor).toBe(
      dark ? "#111111" : "#FFFFFF"
    );
    await act(async () => modal.props.onShow());
    expect(onShow).toHaveBeenCalledTimes(1);
    await act(async () =>
      tree.root
        .findByProps({ accessibilityLabel: "Close capture photo tip" })
        .props.onPress()
    );
    await act(async () =>
      tree.root.findByProps({ accessibilityLabel: "Got it" }).props.onPress()
    );
    expect(onClose).toHaveBeenCalledTimes(2);
  }
);

it("disables photo mutation and identification while submission is busy", async () => {
  await act(async () => {
    tree = create(
      <CapturePhotoReview
        images={images}
        busy
        onRemove={jest.fn()}
        onAddAnother={jest.fn()}
        onIdentify={jest.fn()}
        onBack={jest.fn()}
      />
    );
  });
  expect(
    tree.root.findByProps({ accessibilityLabel: "Remove photo 1" }).props
      .disabled
  ).toBe(true);
  expect(
    tree.root.findByProps({ accessibilityLabel: "Retake photos" }).props
      .disabled
  ).toBe(true);
  expect(
    tree.root.findByProps({ accessibilityLabel: "Identify Bird" }).props
      .disabled
  ).toBe(true);
});

it("shows the single-photo review with an empty add slot and preserves removal identity", async () => {
  const add = jest.fn(),
    remove = jest.fn();
  await act(async () => {
    tree = create(
      <CapturePhotoReview
        images={[images[0]]}
        onBack={jest.fn()}
        onRemove={remove}
        onAddAnother={add}
        onIdentify={jest.fn()}
      />
    );
  });
  expect(
    tree.root.findByProps({ accessibilityLabel: "Selected bird photo 1" }).props
      .source.uri
  ).toBe(images[0].uri);
  await act(async () =>
    tree.root
      .findByProps({ accessibilityLabel: "Add another photo" })
      .props.onPress()
  );
  expect(add).toHaveBeenCalledTimes(1);
  await act(async () =>
    tree.root
      .findByProps({ accessibilityLabel: "Remove photo 1" })
      .props.onPress()
  );
  expect(remove).toHaveBeenCalledWith(0);
});
