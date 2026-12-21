import { feedService } from "../../src/services/firebase/feed.service";
import { submitFeedCommentMutation } from "../../src/services/firebase/feedCommentMutation.service";
jest.mock("../../src/services/firebase/feedCommentMutation.service", () => ({
  submitFeedCommentMutation: jest.fn(),
}));
beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(submitFeedCommentMutation).mockResolvedValue({ changed: true });
});
test("edit delegates to Firebase with trimmed content and no trusted caller identity in the payload", async () => {
  await feedService.editComment("p", "c", "owner", " update ");
  expect(submitFeedCommentMutation).toHaveBeenCalledWith("owner", {
    action: "edit",
    postId: "p",
    commentId: "c",
    content: "update",
  });
});
test("reply deletion delegates once and returns whether the Firebase transaction changed the count", async () => {
  jest
    .mocked(submitFeedCommentMutation)
    .mockResolvedValueOnce({ changed: false });
  expect(await feedService.deleteComment("p", "c", "owner", "r")).toBe(false);
  expect(submitFeedCommentMutation).toHaveBeenCalledWith("owner", {
    action: "delete",
    postId: "p",
    commentId: "c",
    replyId: "r",
  });
});
test("report includes target IDs and Firebase failures propagate for retry", async () => {
  await feedService.reportComment("viewer", "p", "c", " Spam ", "r");
  expect(submitFeedCommentMutation).toHaveBeenCalledWith("viewer", {
    action: "report",
    postId: "p",
    commentId: "c",
    replyId: "r",
    reason: "Spam",
  });
  jest
    .mocked(submitFeedCommentMutation)
    .mockRejectedValueOnce(new Error("offline"));
  await expect(
    feedService.reportComment("viewer", "p", "c", "Spam")
  ).rejects.toThrow("offline");
});
test("empty edit/report does not submit a mutation", async () => {
  await expect(
    feedService.editComment("p", "c", "owner", " ")
  ).rejects.toThrow();
  await expect(
    feedService.reportComment("owner", "p", "c", " ")
  ).rejects.toThrow();
  expect(submitFeedCommentMutation).not.toHaveBeenCalled();
});
