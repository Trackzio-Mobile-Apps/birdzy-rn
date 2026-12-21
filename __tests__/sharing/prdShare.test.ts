import { shareFeedAttachments } from "../../src/services/sharing/feedShare.service";
jest.mock("../../src/services/sharing/feedShare.service", () => ({ shareFeedAttachments: jest.fn().mockResolvedValue({ success: true }) }));
import { Share } from "react-native";
import { shareBird, sharePost } from "../../src/utils/shareUtils";

jest.mock("../../src/constants/appStoreConstants", () => ({
  getAppStoreUrl: () => "https://play.google.com/store/apps/details?id=birdzy",
  getAppStoreUrls: () => ["https://apps.apple.com/app/id123", "https://play.google.com/store/apps/details?id=birdzy"],
}));
jest.mock("../../src/services/analytics/analytics.service", () => ({ analyticsService: { logEvent: jest.fn() } }));
jest.mock("../../src/features/app-logs/app-logs.store", () => ({
  useAppLogsStore: { getState: () => ({ info: jest.fn(), error: jest.fn() }) },
}));
beforeEach(() => {
  jest.spyOn(Share, "share").mockResolvedValue({ action: Share.sharedAction });
});
afterEach(() => jest.restoreAllMocks());
test("bird shares contain only the app link", async () => {
  await shareBird("Robin", "Erithacus rubecula", "https://image.test/bird.jpg");
  expect(Share.share).toHaveBeenCalledWith(expect.objectContaining({
    message: "https://play.google.com/store/apps/details?id=birdzy",
  }));
});
test("feed share includes title, both image links and both configured store links", async () => {
  await sharePost("post1", "Seen today", "https://image.test/one.jpg", "Robin", ["https://image.test/one.jpg", "https://image.test/two.jpg"]);
  expect(shareFeedAttachments).toHaveBeenCalledWith(
    ["https://image.test/one.jpg", "https://image.test/two.jpg"],
    "Robin\n\nSeen today\n\nhttps://apps.apple.com/app/id123\n\nhttps://play.google.com/store/apps/details?id=birdzy", "Robin"
  );
});
