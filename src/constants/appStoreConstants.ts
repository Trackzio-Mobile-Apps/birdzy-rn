/**
 * App Constants - Package IDs and App Store information
 * Centralized store IDs for rating/sharing functionality
 *
 * Android app link: https://play.google.com/store/apps/details?id=com.trackzio.birds
 * Store URLs can be overridden via Firebase Remote Config (androidPlayStoreUrl, iosAppStoreUrl).
 * iOS listing id: set APP_STORE_ID in env (or RC iosAppStoreUrl). Do not use Rockzy id 6758651735.
 */

import { Platform } from "react-native";
import { APP_STORE_ID, PLAY_STORE_ID } from "./env";

/** Android package ID for Google Play Store (Birdzy) */
export const ANDROID_PACKAGE_ID = (
  PLAY_STORE_ID || "com.trackzio.birds"
) as string;

/** iOS App Store ID from env when Birdzy has a listing; empty until set. */
export const IOS_APP_STORE_ID = (APP_STORE_ID || "") as string;

/** App rating/sharing constants (static fallbacks when Remote Config is not used) */
export const APP_STORE_CONSTANTS = {
  ANDROID_PACKAGE_ID,
  IOS_APP_STORE_ID,
  ANDROID_PLAY_STORE_URL: `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE_ID}`,
  get IOS_APP_STORE_URL(): string {
    return IOS_APP_STORE_ID
      ? `https://apps.apple.com/app/id${IOS_APP_STORE_ID}`
      : "";
  },
} as const;

/**
 * Returns the app store URL for the current platform.
 * Uses Remote Config (androidPlayStoreUrl / iosAppStoreUrl) when available, otherwise APP_STORE_CONSTANTS.
 */
export function getAppStoreUrl(): string {
  try {
    const {
      getRemoteConfigValue,
    } = require("../services/remoteConfig/remoteConfig.service");
    const url =
      Platform.OS === "ios"
        ? getRemoteConfigValue("iosAppStoreUrl")
        : getRemoteConfigValue("androidPlayStoreUrl");
    if (url && typeof url === "string" && url.length > 0) {
      return url;
    }
  } catch {
    // Remote Config not ready or not available
  }
  return Platform.OS === "ios"
    ? APP_STORE_CONSTANTS.IOS_APP_STORE_URL
    : APP_STORE_CONSTANTS.ANDROID_PLAY_STORE_URL;
}

/** All configured platform links for a feed share, without inventing a missing iOS listing. */
export function getAppStoreUrls(): string[] {
  let ios = APP_STORE_CONSTANTS.IOS_APP_STORE_URL;
  let android: string = APP_STORE_CONSTANTS.ANDROID_PLAY_STORE_URL;
  try {
    const {
      getRemoteConfigValue,
    } = require("../services/remoteConfig/remoteConfig.service");
    ios = getRemoteConfigValue("iosAppStoreUrl") || ios;
    android = getRemoteConfigValue("androidPlayStoreUrl") || android;
  } catch {
    /* Use configured static links until Remote Config is ready. */
  }
  return [...new Set([ios, android].filter(Boolean))];
}
