/**
 * Free tier: cap on saved sound recordings in the audio gallery.
 */

import {
  useSubscriptionStore,
  selectIsPremium,
} from "../../features/subscription/subscription.store";
import {
  FREE_AUDIO_GALLERY_LIMIT_FALLBACK,
} from "../../constants/appConstants";
import { getRemoteConfigValue } from "../remoteConfig/remoteConfig.service";
import { archetypeService } from "../archetype/archetype.service";

export async function getAudioGalleryClipCount(): Promise<number> {
  try {
    const data = await archetypeService.getGalleryAudio();
    return (
      (data.identified?.count ?? data.identified?.files?.length ?? 0) +
      (data.unknown?.count ?? data.unknown?.files?.length ?? 0)
    );
  } catch {
    return 0;
  }
}

export async function canAddAudioGalleryClip(): Promise<boolean> {
  if (selectIsPremium(useSubscriptionStore.getState())) return true;
  const count = await getAudioGalleryClipCount();
  return count < getFreeAudioGalleryLimit();
}

export function getFreeAudioGalleryLimit(): number {
  try {
    const value = getRemoteConfigValue("freeSoundClipLimit");
    return typeof value === "number" && value >= 0
      ? value
      : FREE_AUDIO_GALLERY_LIMIT_FALLBACK;
  } catch {
    return FREE_AUDIO_GALLERY_LIMIT_FALLBACK;
  }
}
