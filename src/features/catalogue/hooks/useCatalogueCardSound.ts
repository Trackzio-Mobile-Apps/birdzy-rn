import { useCallback, useRef, useState } from "react";
import { Alert } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { soundRecordingService } from "../../../services/audio/soundRecording.service";
import { useAppLogsStore } from "../../app-logs/app-logs.store";

/** Warm the first remote sound URL for visible catalogue / search cards. */
export function prefetchCatalogueCardSounds(
  items: Array<{ soundUrls?: string[] | null } | null | undefined>,
  limit = 8
): void {
  const urls: string[] = [];
  for (const item of items) {
    const first = item?.soundUrls?.find(
      (uri) => typeof uri === "string" && uri.trim().length > 0
    );
    if (first) urls.push(first.trim());
  }
  soundRecordingService.prefetchMany(urls, limit);
}

/** Play / stop the first bird sound on a catalogue card (Figma 8609:40912 speaker). */
export function useCatalogueCardSound() {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const activeId = useRef<string | null>(null);
  const request = useRef(0);

  useFocusEffect(
    useCallback(() => {
      return () => {
        request.current += 1;
        activeId.current = null;
        void soundRecordingService.stopPlayback();
        setPlayingId(null);
      };
    }, [])
  );

  const toggleSound = useCallback(async (id: string, urls?: string[]) => {
    const token = ++request.current;
    if (activeId.current === id) {
      activeId.current = null;
      setPlayingId(null);
      void soundRecordingService.stopPlayback();
      return;
    }
    const candidates = [
      ...new Set(
        urls
          ?.filter((u) => typeof u === "string" && u.trim().length > 0)
          .map((u) => u.trim())
      ),
    ];
    if (!candidates.length) return;
    activeId.current = id;
    setPlayingId(id);
    for (const [index, url] of candidates.entries()) {
      if (token !== request.current) return;
      try {
        await soundRecordingService.play(url, {
          onEnd: () => {
            if (token !== request.current) return;
            activeId.current = null;
            setPlayingId(null);
          },
        });
        return;
      } catch (error) {
        if (token !== request.current) return;
        // Available in signed builds through Settings → App Logs. Do not log
        // signed URLs, tokens, or native exception strings containing URLs.
        useAppLogsStore.getState().warn("[CardSound] Playback failed", {
          cardId: id,
          candidate: index + 1,
          errorType: error instanceof Error ? error.name : "UnknownError",
        });
      }
    }
    if (token !== request.current) return;
    activeId.current = null;
    setPlayingId(null);
    Alert.alert(
      "Sound unavailable",
      "This bird sound could not be played. Check your connection and try again."
    );
  }, []);

  return { playingId, toggleSound };
}
