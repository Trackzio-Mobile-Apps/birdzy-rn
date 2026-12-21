"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { initializeApp, deleteApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { mutateComment, parseMutation } = require("../src/commentMutation");
const projectId = "demo-birdzy-feed";
let app;
let db;
before(async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST)
    throw new Error(
      "Run only through the dedicated demo-project emulator command."
    );
  app = initializeApp({ projectId });
  db = getFirestore(app);
  await db
    .doc("posts/p")
    .set({
      userId: "owner",
      userName: "Owner",
      content: "Post",
      likes: [],
      comments: 1,
      shares: 0,
      createdAt: new Date(),
    });
  await db
    .doc("posts/p/comments/c")
    .set({
      userId: "owner",
      userName: "Owner",
      content: "Comment",
      likes: [],
      replyCount: 1,
      createdAt: new Date(),
    });
  await db
    .doc("posts/p/comments/c/replies/r")
    .set({
      userId: "owner",
      userName: "Owner",
      content: "Reply",
      likes: [],
      createdAt: new Date(),
    });
});
after(async () => {
  if (db) await db.terminate();
  if (app) await deleteApp(app);
});
function request(path, method = "GET", fields) {
  return fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${projectId}/databases/(default)/documents/${path}`,
    {
      method,
      headers: { "Content-Type": "application/json" },
      ...(fields ? { body: JSON.stringify({ fields }) } : {}),
    }
  );
}
test("public comment and reply listeners remain readable", async () => {
  assert.equal((await request("posts/p/comments/c")).status, 200);
  assert.equal((await request("posts/p/comments/c/replies/r")).status, 200);
});
test("clients cannot forge authors, change content/likes/counters or delete comment records", async () => {
  for (const path of [
    "posts/p/comments/c",
    "posts/p/comments/c/replies/r",
    "posts/p/comments/new",
  ]) {
    assert.equal(
      (
        await request(path, "PATCH", {
          content: { stringValue: "forged" },
          userId: { stringValue: "victim" },
          likes: { arrayValue: {} },
        })
      ).status,
      403
    );
    assert.equal((await request(path, "DELETE")).status, 403);
  }
});

test("Firebase admin transactions create/edit/delete comments and replies with atomic counts", async () => {
  const identity = { id: "birder", name: "Birder", avatar: null };
  const timestamp = () => FieldValue.serverTimestamp();
  const target = { postId: "p", commentId: "server-comment" };
  const create = parseMutation({ ...target, action: "create", content: "Created by Firebase" });
  await mutateComment(db, timestamp, identity, create);
  await mutateComment(db, timestamp, identity, create);
  assert.equal((await db.doc("posts/p").get()).data().comments, 2);
  await mutateComment(db, timestamp, identity, { ...target, action: "edit", content: "Edited" });
  assert.equal((await db.doc("posts/p/comments/server-comment").get()).data().content, "Edited");
  await mutateComment(db, timestamp, identity, { ...target, action: "create", replyId: "server-reply", content: "Reply" });
  assert.equal((await db.doc("posts/p/comments/server-comment").get()).data().replyCount, 1);
  await mutateComment(db, timestamp, identity, { ...target, action: "delete", replyId: "server-reply" });
  assert.equal((await db.doc("posts/p/comments/server-comment").get()).data().replyCount, 0);
  await mutateComment(db, timestamp, identity, { ...target, action: "delete" });
  await mutateComment(db, timestamp, identity, { ...target, action: "delete" });
  assert.equal((await db.doc("posts/p").get()).data().comments, 1);
});

test("direct clients cannot forge a verified comment moderation report", async () => {
  const response = await request("reports/forged-comment-report", "PATCH", {
    postId: { stringValue: "p" }, reportedBy: { stringValue: "victim" },
    commentId: { stringValue: "c" }, targetType: { stringValue: "comment" },
    reason: { stringValue: "forged report" },
  });
  assert.equal(response.status, 403);
});
