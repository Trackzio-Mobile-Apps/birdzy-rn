import RNFS from "react-native-fs";
import NativeShare from "react-native-share";
import { shareFeedAttachments } from "../../src/services/sharing/feedShare.service";

jest.mock("react-native-share", () => ({
  __esModule: true,
  default: { open: jest.fn() },
}));
jest.mock("react-native-fs", () => ({
  __esModule: true,
  default: {
    CachesDirectoryPath: "/cache",
    mkdir: jest.fn(),
    readDir: jest.fn().mockResolvedValue([]),
    downloadFile: jest.fn(),
    stat: jest.fn().mockResolvedValue({ size: 20 }),
    unlink: jest.fn().mockResolvedValue(undefined),
  },
}));
beforeEach(() => {
  jest.clearAllMocks();
  jest
    .mocked(RNFS.downloadFile)
    .mockReturnValue({
      jobId: 1,
      promise: Promise.resolve({ jobId: 1, statusCode: 200, bytesWritten: 20 }),
    });
  jest
    .mocked(NativeShare.open)
    .mockResolvedValue({ success: true, message: "shared" });
});
test("attaches two local image files plus message; keeps files for the recipient", async () => {
  await shareFeedAttachments(
    ["https://host/one.jpg", "https://host/two.png", "https://host/one.jpg"],
    "Title + app links",
    "Title"
  );
  const options = jest.mocked(NativeShare.open).mock.calls[0][0];
  expect(options).toMatchObject({
    message: "Title + app links",
    failOnCancel: false,
    type: "image/*",
    useInternalStorage: true,
  });
  expect(options.urls).toHaveLength(2);
  expect(
    options.urls?.every((url) =>
      url.startsWith("file:///cache/birdzy-feed-shares/share-")
    )
  ).toBe(true);
  expect(RNFS.unlink).not.toHaveBeenCalled();
});
test("does not open a misleading text-only share when an image download fails", async () => {
  jest
    .mocked(RNFS.downloadFile)
    .mockReturnValue({
      jobId: 1,
      promise: Promise.resolve({ jobId: 1, statusCode: 404, bytesWritten: 0 }),
    });
  await expect(
    shareFeedAttachments(["https://host/one.jpg"], "message")
  ).rejects.toThrow("download");
  expect(NativeShare.open).not.toHaveBeenCalled();
  expect(RNFS.unlink).toHaveBeenCalled();
});
test("cancellation is returned without failure and old share files are pruned", async () => {
  jest
    .mocked(RNFS.readDir)
    .mockResolvedValueOnce([
      {
        name: "share-100-0.jpg",
        path: "/cache/birdzy-feed-shares/share-100-0.jpg",
        mtime: new Date(0),
        isFile: () => true,
      } as any,
    ]);
  jest
    .mocked(NativeShare.open)
    .mockResolvedValueOnce({ success: false, message: "cancelled" });
  expect(
    await shareFeedAttachments(["https://host/a.jpg"], "message")
  ).toMatchObject({ success: false });
  expect(RNFS.unlink).toHaveBeenCalledWith(
    "/cache/birdzy-feed-shares/share-100-0.jpg"
  );
});
