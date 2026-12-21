import React from "react";
import { act, create } from "react-test-renderer";
import { TextInput } from "react-native";
import { ReportModal } from "../../src/molecules/ReportModal/ReportModal";

jest.mock("../../src/hooks/useTheme", () => ({
  useTheme: () => ({ mode: "light", colors: {}, radius: { xl: 16 } }),
}));
jest.mock("../../src/atoms", () => ({
  Text: jest.requireActual("react-native").Text,
  Button: "FormButton",
}));
jest.mock("@/components/shared/CloseIcon", () => ({ CloseIcon: () => null }));
jest.mock("../../src/design-system/modalTokens", () => ({
  getPopupChromeStyle: () => ({}),
}));
jest.mock("../../src/utils/dismissKeyboardSmooth", () => ({
  dismissKeyboardSmooth: jest.fn().mockResolvedValue(undefined),
}));

test("prefills an edit, retains the draft on submission failure, and permits retry", async () => {
  jest.useFakeTimers();
  const submit = jest
    .fn()
    .mockRejectedValueOnce(new Error("Offline"))
    .mockResolvedValueOnce(undefined);
  const close = jest.fn();
  let tree: any;
  await act(async () => {
    tree = create(
      <ReportModal
        visible
        initialMessage="Original comment"
        onSubmit={submit}
        onClose={close}
      />
    );
  });
  expect(tree.root.findByType(TextInput).props.value).toBe("Original comment");
  await act(async () =>
    tree.root.findByType(TextInput).props.onChangeText("Updated comment")
  );
  await act(async () => {
    const saving = tree.root.findByType("FormButton").props.onPress();
    await jest.runAllTimersAsync();
    await saving;
  });
  expect(close).not.toHaveBeenCalled();
  expect(tree.root.findByType(TextInput).props.value).toBe("Updated comment");
  expect(
    tree.root.findByProps({ accessibilityRole: "alert" }).props.children
  ).toBe("Offline");
  await act(async () => {
    const saving = tree.root.findByType("FormButton").props.onPress();
    await jest.runAllTimersAsync();
    await saving;
  });
  expect(close).toHaveBeenCalledTimes(1);
  expect(submit).toHaveBeenLastCalledWith("Updated comment");
  await act(async () => tree.unmount());
  jest.useRealTimers();
});
