"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  authenticateSession,
  parseMutation,
  mutateComment,
  createCommentMutationHandler,
} = require("../src/commentMutation");
const owner = { id: "owner", name: "Birder", avatar: null };
const clock = () => "server-time";
function memoryDb(seed = {}) {
  const values = new Map(Object.entries(seed));
  let sequence = 0;
  const snapshot = (path) => ({
    exists: values.has(path),
    data: () => values.get(path),
  });
  function ref(path) {
    return {
      path,
      collection: (name) => collection(`${path}/${name}`),
      get: async () => snapshot(path),
    };
  }
  function collection(path) {
    return {
      doc: (id) => ref(`${path}/${id || `generated-${sequence++}`}`),
      add: async (data) => {
        const pathId = `${path}/generated-${sequence++}`;
        values.set(pathId, data);
        return ref(pathId);
      },
    };
  }
  return {
    values,
    collection,
    runTransaction: async (action) => {
      const writes = [];
      const result = await action({
        get: async (target) => snapshot(target.path),
        set: (target, data) => writes.push(() => values.set(target.path, data)),
        update: (target, data) =>
          writes.push(() =>
            values.set(target.path, { ...values.get(target.path), ...data })
          ),
        delete: (target) => writes.push(() => values.delete(target.path)),
      });
      writes.forEach((write) => write());
      return result;
    },
  };
}
const target = { postId: "p", commentId: "c" };
const post = { userId: "post-owner", comments: 0 };

test("validates the bearer through the configured issuer and derives identity from its profile", async () => {
  let sent;
  const identity = await authenticateSession(
    "Bearer session",
    "https://issuer.test/api/auth/me",
    async (url, options) => {
      sent = { url, options };
      return {
        ok: true,
        status: 200,
        json: async () => ({
          user: { _id: "owner", name: { full: "Birder" } },
        }),
      };
    }
  );
  assert.deepEqual(identity, owner);
  assert.equal(sent.options.headers.Authorization, "Bearer session");
  assert.equal(sent.options.redirect, "error");
});
test("fails closed for missing, expired, inactive and unavailable issuer sessions", async () => {
  await assert.rejects(
    authenticateSession("", "https://issuer.test/auth/me", async () => {}),
    (error) => error.status === 401
  );
  await assert.rejects(
    authenticateSession(
      "Bearer t",
      "http://issuer.test/auth/me",
      async () => {}
    ),
    (error) => error.status === 503
  );
  await assert.rejects(
    authenticateSession(
      "Bearer t",
      "https://issuer.test/auth/me",
      async () => ({ status: 401 })
    ),
    (error) => error.status === 401
  );
  await assert.rejects(
    authenticateSession("Bearer t", "https://issuer.test/auth/me", async () => {
      throw new Error("private upstream failure");
    }),
    (error) => error.status === 503 && !error.message.includes("private")
  );
  await assert.rejects(
    authenticateSession(
      "Bearer t",
      "https://issuer.test/auth/me",
      async () => ({
        ok: true,
        status: 200,
        json: async () => ({ user: { id: "owner", isActive: false } }),
      })
    ),
    (error) => error.status === 401
  );
});
test("rejects forged identity, path traversal, oversized content and ambiguous likes", () => {
  for (const body of [
    { ...target, action: "edit", content: "x", userId: "victim" },
    { ...target, commentId: "c/replies/r", action: "delete" },
    { ...target, action: "edit", content: "x".repeat(5001) },
    { ...target, action: "like" },
  ])
    assert.throws(
      () => parseMutation(body),
      (error) => error.status === 400
    );
});
test("create writes verified actor, counter and notification once even after a repeated request", async () => {
  const db = memoryDb({ "posts/p": post });
  const input = parseMutation({
    ...target,
    action: "create",
    content: " Hello ",
  });
  assert.deepEqual(await mutateComment(db, clock, owner, input), {
    changed: true,
  });
  assert.equal(db.values.get("posts/p/comments/c").userId, "owner");
  assert.equal(db.values.get("posts/p/comments/c").content, "Hello");
  assert.equal(db.values.get("posts/p").comments, 1);
  assert.deepEqual(await mutateComment(db, clock, owner, input), {
    changed: false,
  });
  assert.equal(db.values.get("posts/p").comments, 1);
  assert.equal(
    [...db.values.keys()].filter((key) => key.includes("/notifications/"))
      .length,
    1
  );
});
test("another user's edits and deletes are denied without writes", async () => {
  for (const action of ["edit", "delete"]) {
    const db = memoryDb({
      "posts/p": post,
      "posts/p/comments/c": { userId: "victim", content: "original" },
    });
    await assert.rejects(
      mutateComment(db, clock, owner, {
        ...target,
        action,
        content: "changed",
      }),
      (error) => error.status === 403
    );
    assert.equal(db.values.get("posts/p/comments/c").content, "original");
  }
});
test("owner edits preserve identity and replies; deletion decrements once and keeps other people's replies", async () => {
  const db = memoryDb({
    "posts/p": { ...post, comments: 1 },
    "posts/p/comments/c": { userId: "owner", content: "old", replyCount: 1 },
    "posts/p/comments/c/replies/r": { userId: "other", content: "reply" },
  });
  await mutateComment(db, clock, owner, {
    ...target,
    action: "edit",
    content: "updated",
  });
  assert.equal(db.values.get("posts/p/comments/c").userId, "owner");
  await mutateComment(db, clock, owner, { ...target, action: "delete" });
  assert.equal(db.values.get("posts/p").comments, 0);
  assert.equal(db.values.get("posts/p/comments/c").isDeleted, true);
  assert.equal(db.values.get("posts/p/comments/c/replies/r").content, "reply");
  assert.deepEqual(
    await mutateComment(db, clock, owner, { ...target, action: "delete" }),
    { changed: false }
  );
  assert.equal(db.values.get("posts/p").comments, 0);
});
test("reply creation/deletion maintains the parent count without altering the post count", async () => {
  const db = memoryDb({
    "posts/p": { ...post, comments: 1 },
    "posts/p/comments/c": { userId: "other", content: "parent", replyCount: 0 },
  });
  await mutateComment(db, clock, owner, {
    ...target,
    replyId: "r",
    action: "create",
    content: "reply",
  });
  assert.equal(db.values.get("posts/p/comments/c").replyCount, 1);
  await mutateComment(db, clock, owner, {
    ...target,
    replyId: "r",
    action: "delete",
  });
  await mutateComment(db, clock, owner, {
    ...target,
    replyId: "r",
    action: "delete",
  });
  assert.equal(db.values.get("posts/p/comments/c").replyCount, 0);
  assert.equal(db.values.get("posts/p").comments, 1);
});
test("likes set a desired state idempotently and preserve other users' likes", async () => {
  const db = memoryDb({
    "posts/p/comments/c": {
      userId: "other",
      content: "comment",
      likes: ["other"],
    },
  });
  await mutateComment(db, clock, owner, {
    ...target,
    action: "like",
    liked: true,
  });
  await mutateComment(db, clock, owner, {
    ...target,
    action: "like",
    liked: true,
  });
  assert.deepEqual(db.values.get("posts/p/comments/c").likes, [
    "other",
    "owner",
  ]);
  await mutateComment(db, clock, owner, {
    ...target,
    action: "like",
    liked: false,
  });
  assert.deepEqual(db.values.get("posts/p/comments/c").likes, ["other"]);
});
test("report records the authenticated reporter and full reply context", async () => {
  const db = memoryDb({
    "posts/p/comments/c/replies/r": { userId: "other", content: "reply" },
  });
  await mutateComment(db, clock, owner, {
    ...target,
    replyId: "r",
    action: "report",
    reason: "spam",
  });
  const report = [...db.values.entries()].find(([key]) =>
    key.startsWith("reports/")
  )[1];
  assert.deepEqual(report, {
    ...target,
    replyId: "r",
    targetType: "reply",
    reportedBy: "owner",
    reason: "spam",
    createdAt: "server-time",
  });
});
test("HTTP handler rejects unsupported requests and never exposes internal errors", async () => {
  const response = {
    headers: {},
    set(key, value) {
      this.headers[key] = value;
      return this;
    },
    status(value) {
      this.code = value;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    },
  };
  const handler = createCommentMutationHandler({
    getDb: () => {
      throw new Error("database private details");
    },
    timestamp: clock,
    profileUrl: () => "https://issuer.test/auth/me",
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ user: { id: "owner" } }),
    }),
  });
  await handler({ method: "GET" }, response);
  assert.equal(response.code, 405);
  await handler(
    {
      method: "POST",
      get: (key) =>
        key === "content-type" ? "application/json" : "Bearer session",
      body: { ...target, action: "delete" },
    },
    response
  );
  assert.equal(response.code, 503);
  assert.equal(response.headers["Cache-Control"], "no-store");
  assert.ok(!response.body.error.includes("private"));
});
