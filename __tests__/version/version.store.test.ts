const mockConfig: Record<string, string> = {};
let mockStoreUrl = "https://store.example/birdzy";
jest.mock("../../src/services/remoteConfig/remoteConfig.service", () => ({
  getRemoteConfigValue: (key: string) => mockConfig[key] ?? "",
}));
jest.mock("../../src/constants/appStoreConstants", () => ({
  getAppStoreUrl: () => mockStoreUrl,
}));
jest.mock("react-native-device-info", () => ({
  getVersion: jest.fn(() => "2.7.4"),
}));
import { getVersion } from "react-native-device-info";
import { useVersionStore } from "../../src/features/version/version.store";
beforeEach(() => {
  useVersionStore.getState().reset();
  jest.clearAllMocks();
  Object.keys(mockConfig).forEach((key) => delete mockConfig[key]);
  mockStoreUrl = "https://store.example/birdzy";
});
test("uses the installed app version instead of the JavaScript placeholder", async () => {
  await useVersionStore.getState().checkVersion();
  expect(getVersion).toHaveBeenCalled();
  expect(useVersionStore.getState()).toMatchObject({
    isLoading: false,
    error: null,
    versionInfo: {
      currentVersion: "2.7.4",
      latestVersion: "2.7.4",
      isUpdateRequired: false,
      isUpdateAvailable: false,
    },
  });
});

test("minimum-only config displays the required version and keeps the store destination", async () => {
  mockConfig.minimumAppVersion = "3.0.0";
  await useVersionStore.getState().checkVersion();
  expect(useVersionStore.getState().versionInfo).toMatchObject({
    latestVersion: "3.0.0",
    isUpdateRequired: true,
    updateUrl: mockStoreUrl,
  });
});
test("soft updates compare version segments numerically", async () => {
  mockConfig.latestAppVersion = "2.7.10";
  await useVersionStore.getState().checkVersion();
  expect(useVersionStore.getState().versionInfo).toMatchObject({
    isUpdateRequired: false,
    isUpdateAvailable: true,
  });
});
test("malformed config cannot lock users behind a required update", async () => {
  mockConfig.minimumAppVersion = "999.bad";
  mockConfig.latestAppVersion = "https://example.com";
  await useVersionStore.getState().checkVersion();
  expect(useVersionStore.getState().versionInfo).toMatchObject({
    isUpdateRequired: false,
    isUpdateAvailable: false,
  });
});
test("no store destination means no inescapable update prompt", async () => {
  mockStoreUrl = "";
  mockConfig.minimumAppVersion = "3.0.0";
  await useVersionStore.getState().checkVersion();
  expect(useVersionStore.getState().versionInfo).toMatchObject({
    isUpdateRequired: false,
    isUpdateAvailable: false,
  });
});
