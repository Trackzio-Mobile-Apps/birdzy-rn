"use strict";
const { onRequest } = require("firebase-functions/v2/https");
const { defineString } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { createCommentMutationHandler } = require("./commentMutation");

initializeApp();
const authProfileUrl = defineString("FEED_AUTH_PROFILE_URL");
exports.feedCommentMutation = onRequest(
  {
    region: "us-central1",
    timeoutSeconds: 30,
    memory: "256MiB",
    minInstances: 0,
    maxInstances: 5,
    cors: false,
    invoker: "public",
  },
  createCommentMutationHandler({
    getDb: getFirestore,
    timestamp: () => FieldValue.serverTimestamp(),
    profileUrl: () => authProfileUrl.value(),
  })
);
