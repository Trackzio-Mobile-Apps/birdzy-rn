import axios from "axios";
import { getApp } from "@react-native-firebase/app";
import { useAuthStore } from "../../features/auth/auth.store";

type CommentMutation = {
  action: "create" | "edit" | "delete" | "like" | "report";
  postId: string;
  commentId: string;
  replyId?: string;
  content?: string;
  reason?: string;
  liked?: boolean;
};

/** Native Firebase project selects dev/prod; bearer sessions are verified inside Firebase. */
export async function submitFeedCommentMutation(
  expectedUserId: string,
  input: CommentMutation
): Promise<{ changed: boolean }> {
  const session = useAuthStore.getState();
  if (
    !session.token ||
    !expectedUserId ||
    session.user?.id !== expectedUserId
  ) {
    throw new Error("Please sign in to continue.");
  }
  const ownerId = session.user.id;
  const token = session.token;
  const project = getApp().options.projectId;
  if (!project || !["birdzy-app-dev", "birdzy-app"].includes(project)) {
    throw new Error("Feed is unavailable in this app configuration.");
  }
  const url = `https://us-central1-${project}.cloudfunctions.net/feedCommentMutation`;
  try {
    // Dedicated client: no API-base rewriting, request logging or automatic replay of mutations.
    const response = await axios.post<{ success: boolean; changed: boolean }>(
      url,
      input,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        timeout: 20000,
      }
    );
    if (useAuthStore.getState().user?.id !== ownerId)
      throw new Error("Your session has changed.");
    if (
      response.data?.success !== true ||
      typeof response.data.changed !== "boolean"
    ) {
      throw new Error("Could not save your change. Please retry.");
    }
    return { changed: response.data.changed };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      if (status === 401) throw new Error("Please sign in again.");
      if (status === 403)
        throw new Error("You can only change your own comments.");
      if (status === 404 || status === 409)
        throw new Error("This comment is no longer available. Please refresh.");
      throw new Error("Could not save your change. Please retry.");
    }
    throw error;
  }
}
