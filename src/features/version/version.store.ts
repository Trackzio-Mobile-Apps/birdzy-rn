/**
 * Version check store using Zustand — Remote Config driven.
 *
 * Set Firebase RC (or remoteconfig.template.json defaults):
 * - latestAppVersion: newest store build (e.g. "1.2.0"); empty = no soft update
 * - minimumAppVersion: force-update floor; empty = no hard update
 * Update URL comes from getAppStoreUrl() (RC ios/android URLs or env APP_STORE_ID).
 */

import { create } from "zustand";
import { getVersion } from "react-native-device-info";
import { getAppStoreUrl } from "../../constants/appStoreConstants";

export interface VersionInfo {
  currentVersion: string;
  latestVersion: string;
  isUpdateRequired: boolean;
  isUpdateAvailable: boolean;
  updateUrl?: string;
  releaseNotes?: string;
  updateNotes?: string[]; // Array of update notes for the modal
}

interface VersionState {
  versionInfo: VersionInfo | null;
  isLoading: boolean;
  error: string | null;
  lastChecked: string | null;

  // Actions
  checkVersion: () => Promise<void>;
  reset: () => void;
}

/** Compare dotted numeric store versions (1.2.10 > 1.2.9). */
export function compareAppVersions(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .trim()
      .split(/[.+_-]/)
      .map((part) => {
        const n = parseInt(part, 10);
        return Number.isFinite(n) ? n : 0;
      });
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d > 0) return 1;
    if (d < 0) return -1;
  }
  return 0;
}

function configuredVersion(value: unknown): string {
  const version = typeof value === "string" ? value.trim() : "";
  return /^\d+(?:\.\d+){0,3}$/.test(version) ? version : "";
}

function readRemoteVersionConfig(): {
  latestAppVersion: string;
  minimumAppVersion: string;
} {
  try {
    const { getRemoteConfigValue } =
      require("../../services/remoteConfig/remoteConfig.service") as typeof import("../../services/remoteConfig/remoteConfig.service");
    return {
      latestAppVersion: configuredVersion(
        getRemoteConfigValue("latestAppVersion")
      ),
      minimumAppVersion: configuredVersion(
        getRemoteConfigValue("minimumAppVersion")
      ),
    };
  } catch {
    return { latestAppVersion: "", minimumAppVersion: "" };
  }
}

export const useVersionStore = create<VersionState>((set) => ({
  versionInfo: null,
  isLoading: false,
  error: null,
  lastChecked: null,

  checkVersion: async () => {
    set({ isLoading: true, error: null });
    try {
      const currentVersion = getVersion();
      const { latestAppVersion, minimumAppVersion } = readRemoteVersionConfig();
      const updateUrl = getAppStoreUrl() || undefined;

      const isUpdateRequired =
        !!updateUrl &&
        !!minimumAppVersion &&
        compareAppVersions(currentVersion, minimumAppVersion) < 0;

      const isUpdateAvailable =
        isUpdateRequired ||
        (!!updateUrl &&
          !!latestAppVersion &&
          compareAppVersions(currentVersion, latestAppVersion) < 0);

      const versionInfo: VersionInfo = {
        currentVersion,
        latestVersion:
          isUpdateRequired &&
          (!latestAppVersion ||
            compareAppVersions(minimumAppVersion, latestAppVersion) > 0)
            ? minimumAppVersion
            : latestAppVersion || currentVersion,
        isUpdateRequired,
        isUpdateAvailable,
        updateUrl,
      };

      set({
        versionInfo,
        lastChecked: new Date().toISOString(),
        isLoading: false,
      });
    } catch (error) {
      set({
        error:
          error instanceof Error ? error.message : "Failed to check version",
        isLoading: false,
      });
    }
  },

  reset: () => {
    set({
      versionInfo: null,
      isLoading: false,
      error: null,
      lastChecked: null,
    });
  },
}));
