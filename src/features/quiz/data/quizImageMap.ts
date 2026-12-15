import { ImageSourcePropType } from "react-native";
import { QUIZ_BIRD_LOCAL_IMAGES } from "../../../assets";
import { QUIZ_BIRD_IDS } from "./quizQuestions";
import {
  getQuizBirdRemoteConfigImageKey,
  QUIZ_LEGACY_ID_TO_BIRD_RC_SLUG,
} from "../../../config/quizBirdImageUrls.config";
import { getRemoteConfigValue } from "../../../services/remoteConfig/remoteConfig.service";

/** Remote image URLs keyed by legacy quiz persona id (porcini, reishi, …). */
export function getQuizArchetypeImageMap(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const legacyId of QUIZ_BIRD_IDS) {
    const rcKey = getQuizBirdRemoteConfigImageKey(legacyId);
    if (!rcKey) continue;
    try {
      const url = getRemoteConfigValue(rcKey);
      if (typeof url === "string" && url.trim().length > 0) {
        map[legacyId] = url.trim();
      }
    } catch {
      // Remote Config not initialized — bundled artwork only
    }
  }
  return map;
}

export function getQuizLocalImageSource(
  archetypeId: string
): ImageSourcePropType | undefined {
  return QUIZ_BIRD_LOCAL_IMAGES[
    archetypeId as keyof typeof QUIZ_BIRD_LOCAL_IMAGES
  ];
}

/** Prefer Remote Config URL, then bundled bird artwork for legacy quiz IDs. */
export function getQuizResultDisplaySource(
  archetypeId: string
): ImageSourcePropType | undefined {
  const remote = getQuizArchetypeImageMap()[archetypeId];
  if (remote) {
    return { uri: remote };
  }
  return getQuizLocalImageSource(archetypeId);
}

export function getQuizArchetypeImageSources(): Record<
  string,
  ImageSourcePropType
> {
  const remote = getQuizArchetypeImageMap();
  const out: Record<string, ImageSourcePropType> = {};
  for (const legacyId of QUIZ_BIRD_IDS) {
    const remoteUrl = remote[legacyId];
    if (remoteUrl) {
      out[legacyId] = { uri: remoteUrl };
      continue;
    }
    const local = getQuizLocalImageSource(legacyId);
    if (local) {
      out[legacyId] = local;
    }
  }
  return out;
}

/** Bird Remote Config slug for a legacy quiz persona id (for diagnostics). */
export function getQuizBirdRcSlugForLegacyId(legacyId: string): string | undefined {
  return QUIZ_LEGACY_ID_TO_BIRD_RC_SLUG[
    legacyId as keyof typeof QUIZ_LEGACY_ID_TO_BIRD_RC_SLUG
  ];
}