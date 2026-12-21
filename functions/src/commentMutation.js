"use strict";

class FeedError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function documentId(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) {
    throw new FeedError(400, "Invalid comment target.");
  }
  return value;
}

function parseMutation(body) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some(
      (key) =>
        ![
          "action",
          "postId",
          "commentId",
          "replyId",
          "content",
          "reason",
          "liked",
        ].includes(key)
    )
  ) {
    throw new FeedError(400, "Invalid request.");
  }
  if (!["create", "edit", "delete", "like", "report"].includes(body.action))
    throw new FeedError(400, "Invalid action.");
  const input = {
    action: body.action,
    postId: documentId(body.postId),
    commentId: documentId(body.commentId),
  };
  if (body.replyId !== undefined) input.replyId = documentId(body.replyId);
  if (body.action === "like") {
    if (typeof body.liked !== "boolean")
      throw new FeedError(400, "Invalid like state.");
    input.liked = body.liked;
  }
  if (
    body.action === "create" ||
    body.action === "edit" ||
    body.action === "report"
  ) {
    const key = body.action === "report" ? "reason" : "content";
    const limit = key === "content" ? 5000 : 2000;
    if (
      typeof body[key] !== "string" ||
      !body[key].trim() ||
      body[key].length > limit
    ) {
      throw new FeedError(
        400,
        key === "content"
          ? "Enter a comment (up to 5000 characters)."
          : "Enter a report (up to 2000 characters)."
      );
    }
    input[key] = body[key].trim();
  }
  return input;
}

/** Validate the existing session through its issuer; never trust a body userId or decoded token. */
async function authenticateSession(authorization, profileUrl, fetchImpl) {
  if (
    typeof authorization !== "string" ||
    authorization.length > 16384 ||
    !/^Bearer [^\s]+$/.test(authorization)
  ) {
    throw new FeedError(401, "Please sign in to continue.");
  }
  let endpoint;
  try {
    endpoint = new URL(profileUrl);
  } catch {
    throw new FeedError(503, "Feed authentication is not configured.");
  }
  if (
    endpoint.protocol !== "https:" ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash ||
    !endpoint.pathname.endsWith("/auth/me")
  ) {
    throw new FeedError(503, "Feed authentication is not configured.");
  }
  let response;
  try {
    response = await fetchImpl(endpoint.href, {
      method: "GET",
      headers: { Authorization: authorization, Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new FeedError(503, "Could not verify your session. Please retry.");
  }
  if (response.status === 401 || response.status === 403)
    throw new FeedError(401, "Please sign in again.");
  if (!response.ok)
    throw new FeedError(503, "Could not verify your session. Please retry.");
  let profile;
  try {
    profile = await response.json();
  } catch {
    throw new FeedError(503, "Could not verify your session. Please retry.");
  }
  const user = profile?.user;
  const id = user?.id || user?._id;
  if (
    profile?.error ||
    typeof id !== "string" ||
    !id ||
    user.isActive === false
  ) {
    throw new FeedError(401, "Please sign in again.");
  }
  const name =
    typeof user.name === "string"
      ? user.name
      : user.name?.full ||
        [user.name?.first, user.name?.last].filter(Boolean).join(" ");
  return {
    id,
    name: typeof name === "string" && name.trim() ? name.trim() : "User",
    avatar: typeof user.picture === "string" ? user.picture : null,
  };
}

/** Admin SDK writes execute only after verified identity and transaction ownership checks. */
async function mutateComment(db, timestamp, identity, input) {
  const userId = identity.id;
  const post = db.collection("posts").doc(input.postId);
  const comment = post.collection("comments").doc(input.commentId);
  const target = input.replyId
    ? comment.collection("replies").doc(input.replyId)
    : comment;
  if (input.action === "report") {
    const existing = await target.get();
    if (!existing.exists || existing.data()?.isDeleted)
      throw new FeedError(404, "This comment is no longer available.");
    await db.collection("reports").add({
      postId: input.postId,
      commentId: input.commentId,
      ...(input.replyId ? { replyId: input.replyId } : {}),
      targetType: input.replyId ? "reply" : "comment",
      reportedBy: userId,
      reason: input.reason,
      createdAt: timestamp(),
    });
    return { changed: true };
  }
  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(target);
    const data = snapshot.data();
    if (input.action === "create") {
      if (snapshot.exists) {
        if (
          data.userId === userId &&
          data.content === input.content &&
          !data.isDeleted
        )
          return { changed: false };
        throw new FeedError(409, "This comment already exists.");
      }
      const postSnapshot = await transaction.get(post);
      const parentSnapshot = input.replyId
        ? await transaction.get(comment)
        : postSnapshot;
      if (
        !postSnapshot.exists ||
        !parentSnapshot.exists ||
        parentSnapshot.data()?.isDeleted
      )
        throw new FeedError(404, "This thread is no longer available.");
      transaction.set(target, {
        userId,
        userName: identity.name,
        userAvatar: identity.avatar,
        content: input.content,
        likes: [],
        createdAt: timestamp(),
        ...(input.replyId ? {} : { replyCount: 0 }),
      });
      const field = input.replyId ? "replyCount" : "comments";
      transaction.update(input.replyId ? comment : post, {
        [field]: Math.max(0, Number(parentSnapshot.data()[field]) || 0) + 1,
        updatedAt: timestamp(),
      });
      const ownerId = postSnapshot.data().userId;
      if (typeof ownerId === "string" && ownerId && ownerId !== userId) {
        const notification = db
          .collection("users")
          .doc(ownerId)
          .collection("notifications")
          .doc();
        transaction.set(notification, {
          type: "comment",
          actorUserId: userId,
          actorUserName: identity.name,
          postId: input.postId,
          commentId: input.commentId,
          content: input.content.slice(0, 100),
          createdAt: timestamp(),
        });
      }
      return { changed: true };
    }
    if (!snapshot.exists) {
      if (input.action === "delete") return { changed: false };
      throw new FeedError(404, "This comment is no longer available.");
    }
    if (input.action === "like") {
      if (data.isDeleted)
        throw new FeedError(409, "This comment has been deleted.");
      const likes = new Set(Array.isArray(data.likes) ? data.likes : []);
      const changed = likes.has(userId) !== input.liked;
      if (input.liked) likes.add(userId);
      else likes.delete(userId);
      if (changed) transaction.update(target, { likes: [...likes] });
      return { changed, liked: input.liked };
    }
    if (data.userId !== userId)
      throw new FeedError(403, "You can only change your own comments.");
    if (data.isDeleted) {
      if (input.action === "delete") return { changed: false };
      throw new FeedError(409, "This comment has been deleted.");
    }
    if (input.action === "edit") {
      transaction.update(target, {
        content: input.content,
        updatedAt: timestamp(),
      });
    } else {
      const parentRef = input.replyId ? comment : post;
      const parent = await transaction.get(parentRef);
      if (!parent.exists)
        throw new FeedError(404, "This thread is no longer available.");
      if (input.replyId) {
        transaction.delete(target);
        transaction.update(comment, {
          replyCount: Math.max(0, (Number(parent.data().replyCount) || 0) - 1),
        });
      } else {
        transaction.update(target, {
          content: "",
          isDeleted: true,
          likes: [],
          updatedAt: timestamp(),
        });
        transaction.update(post, {
          comments: Math.max(0, (Number(parent.data().comments) || 0) - 1),
        });
      }
    }
    return { changed: true };
  });
}

function createCommentMutationHandler({
  getDb,
  timestamp,
  profileUrl,
  fetchImpl = fetch,
}) {
  return async (request, response) => {
    response.set("Cache-Control", "no-store");
    if (request.method !== "POST")
      return response
        .set("Allow", "POST")
        .status(405)
        .json({ error: "Method not allowed." });
    if (!/^application\/json(?:;|$)/i.test(request.get("content-type") || ""))
      return response.status(415).json({ error: "JSON required." });
    try {
      const input = parseMutation(request.body);
      const identity = await authenticateSession(
        request.get("authorization"),
        profileUrl(),
        fetchImpl
      );
      const result = await mutateComment(getDb(), timestamp, identity, input);
      return response.status(200).json({ success: true, ...result });
    } catch (error) {
      // Never expose/log tokens, upstream profile payloads or Firestore internals.
      return response
        .status(error instanceof FeedError ? error.status : 503)
        .json({
          error:
            error instanceof FeedError
              ? error.message
              : "Could not save your change. Please retry.",
        });
    }
  };
}
module.exports = {
  FeedError,
  parseMutation,
  authenticateSession,
  mutateComment,
  createCommentMutationHandler,
};
