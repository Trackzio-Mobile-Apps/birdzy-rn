let mockUserId = "owner";
let mockToken: string | null = "session";
let mockProject = "birdzy-app-dev";
jest.mock("../../src/features/auth/auth.store", () => ({
  useAuthStore: {
    getState: () => ({ user: { id: mockUserId }, token: mockToken }),
  },
}));
jest.mock("@react-native-firebase/app", () => ({
  getApp: () => ({ options: { projectId: mockProject } }),
}));
jest.mock("axios", () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
    isAxiosError: (error: any) => !!error?.isAxiosError,
  },
}));
import axios from "axios";
import { submitFeedCommentMutation } from "../../src/services/firebase/feedCommentMutation.service";
const input = { action: "delete" as const, postId: "p", commentId: "c" };
beforeEach(() => {
  jest.clearAllMocks();
  mockUserId = "owner";
  mockToken = "session";
  mockProject = "birdzy-app-dev";
});
test.each(["birdzy-app-dev", "birdzy-app"])(
  "routes to the native Firebase project (%s) with bearer identity only in the header",
  async (project) => {
    mockProject = project;
    jest
      .mocked(axios.post)
      .mockResolvedValueOnce({ data: { success: true, changed: false } });
    expect(await submitFeedCommentMutation("owner", input)).toEqual({
      changed: false,
    });
    expect(axios.post).toHaveBeenCalledWith(
      `https://us-central1-${project}.cloudfunctions.net/feedCommentMutation`,
      input,
      expect.objectContaining({
        headers: {
          Authorization: "Bearer session",
          "Content-Type": "application/json",
        },
      })
    );
  }
);
test("missing or mismatched sessions never send a request", async () => {
  await expect(submitFeedCommentMutation("other", input)).rejects.toThrow(
    "sign in"
  );
  mockToken = null;
  await expect(submitFeedCommentMutation("owner", input)).rejects.toThrow(
    "sign in"
  );
  expect(axios.post).not.toHaveBeenCalled();
});
test("stale account responses are rejected and mutations are never automatically replayed", async () => {
  jest.mocked(axios.post).mockImplementationOnce(async () => {
    mockUserId = "other";
    return { data: { success: true, changed: true } };
  });
  await expect(submitFeedCommentMutation("owner", input)).rejects.toThrow(
    "session has changed"
  );
  expect(axios.post).toHaveBeenCalledTimes(1);
});
test.each([401, 403, 404, 503])(
  "maps failure %i without exposing server internals or replaying",
  async (status) => {
    jest
      .mocked(axios.post)
      .mockRejectedValueOnce({
        isAxiosError: true,
        response: { status, data: { private: "secret" } },
      });
    await expect(submitFeedCommentMutation("owner", input)).rejects.toThrow();
    expect(axios.post).toHaveBeenCalledTimes(1);
  }
);
