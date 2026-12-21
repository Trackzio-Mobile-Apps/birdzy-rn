import { ensureLocalAudioUri } from "../../../services/ai/ai.service";
import { cropPcm16WavFile } from "../utils/writePcmWav";
import { useUnsuccessfulScanPopup } from "../../../hooks/useUnsuccessfulScanPopup";
import { newScanAttemptId } from "../../../services/session/scanAllowance";
import {
  beginSoundScanAttempt as beginFreeScanAttempt,
  completeSoundScanAttempt as completeFreeScanAttempt,
  cancelSoundScanAttempt as cancelFreeScanAttempt,
} from "../../../services/session/scanQuota";
import type { ScanAttempt } from "../../../services/session/scanAllowance";
import { useCallback, useEffect, useRef, useState } from "react";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { aiService } from "../../../services";
import { CameraStackParamList } from "../../../navigation/types";
import {
  useSubscriptionStore,
  selectIsPremium,
} from "../../../features/subscription/subscription.store";
import { canIdentifyByMode } from "../../../services/session/usageLimit.service";
import {
  incrementLifetimeIdentificationCount,
  isIdentificationMilestone,
} from "../../../services/session/identificationMilestone.service";
import { setPendingIdentificationMilestone } from "../../../services/session/identificationMilestonePending.service";
import {
  mapIdentificationToPossibleMatch,
  getPossibleMatchThumbnailUri,
} from "../../../utils/mushroomApiMappers";
import { awaitPrefetchRemoteImages } from "../../../utils/prefetchImages";
import { getIdentificationUserLocationForApi } from "../locationToggle.helpers";
import { analyticsService } from "../../../services/analytics/analytics.service";
import { EVENTS } from "../../../services/analytics/analytics.events";
import { navigateToSubscriptionMain } from "../../../utils/navigation";
import { performanceService } from "../../../services/performance/performance.service";
import { rescheduleInactivityNotifications } from "../../../services/notifications/scheduledNotifications.service";
import { useIdentificationResultsStore } from "../identificationResults.store";
import { CAMERA_STRINGS } from "../../../config/strings/camera.strings";
import {
  classifySoundIdentifyError,
  type SoundIdentifyErrorKind,
} from "../utils/classifySoundIdentifyError";
import { resetCameraStackToResults } from "../identifyCameraNavigation";
import type { OtherPossibleMatchesReturnTo } from "../../../navigation/types";
const BIRD_IDENTIFICATION_TRACE = "bird_identification";

export type SoundIdentificationInput = {
  audioUri: string;
  audioDurationSec: number;
  recordedAt: number;
  cropStartSec?: number;
  cropDurationSec?: number;
};

export function useSoundIdentificationFlow(
  navigation: NativeStackNavigationProp<CameraStackParamList>,
  options?: {
    onRetrySound?: () => void;
    returnTo?: OtherPossibleMatchesReturnTo;
  }
) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState<"analyzing" | "preparing">(
    "analyzing"
  );
  const [soundError, setSoundError] = useState<SoundIdentifyErrorKind | null>(
    null
  );
  const [showUpgradeSheet, setShowUpgradeSheet] = useState(false);
  const runIdRef = useRef(0);
  const activeAttempt = useRef<ScanAttempt | null>(null);
  const failedAttemptId = useRef(newScanAttemptId());
  const lastInputRef = useRef<SoundIdentificationInput | null>(null);
  useUnsuccessfulScanPopup(
    soundError !== null,
    failedAttemptId.current,
    undefined,
    "sound"
  );
  const startingRef = useRef(false);
  useEffect(
    () => () => {
      runIdRef.current += 1;
      if (activeAttempt.current) cancelFreeScanAttempt(activeAttempt.current);
    },
    []
  );

  const navigateToSoundNoMatch = useCallback(
    (
      input: SoundIdentificationInput,
      extras?: { uploadedSoundUrls?: string[]; uploadedImageUrls?: string[] }
    ) => {
      useIdentificationResultsStore.getState().setResults([], undefined, {
        uploadedSoundUrls: extras?.uploadedSoundUrls,
        uploadedImageUrls: extras?.uploadedImageUrls,
      });
      resetCameraStackToResults(navigation, "SoundNoMatch", {
        returnTo: options?.returnTo,
        audioUri: input.audioUri,
        audioDurationSec: input.audioDurationSec,
        recordedAt: input.recordedAt,
        uploadedSoundUrls: extras?.uploadedSoundUrls,
        uploadedImageUrls: extras?.uploadedImageUrls,
        cropStartSec: input.cropStartSec,
        cropDurationSec: input.cropDurationSec,
      });
    },
    [navigation, options?.returnTo]
  );

  const navigateToPossibleMatches = useCallback(
    (
      input: SoundIdentificationInput,
      possibleMatches: ReturnType<typeof mapIdentificationToPossibleMatch>[],
      extras?: { uploadedSoundUrls?: string[]; uploadedImageUrls?: string[] }
    ) => {
      useIdentificationResultsStore
        .getState()
        .setResults(possibleMatches, undefined, {
          uploadedSoundUrls: extras?.uploadedSoundUrls,
          uploadedImageUrls: extras?.uploadedImageUrls,
        });
      resetCameraStackToResults(navigation, "OtherPossibleMatches", {
        title: CAMERA_STRINGS.results.possibleMatchesHeading,
        matches: possibleMatches,
        fromSound: true,
        returnTo: options?.returnTo,
        audioUri: input.audioUri,
        audioDurationSec: input.audioDurationSec,
        recordedAt: input.recordedAt,
      });
    },
    [navigation, options?.returnTo]
  );

  const startIdentification = useCallback(
    async (input: SoundIdentificationInput) => {
      if (startingRef.current) return;
      startingRef.current = true;
      lastInputRef.current = input;
      const runId = ++runIdRef.current;
      failedAttemptId.current = newScanAttemptId();
      const isStale = () => runIdRef.current !== runId;
      try {
        setSoundError(null);
        setShowUpgradeSheet(false);
        setLoadingPhase("analyzing");
        setIsAnalyzing(true);

        void performanceService.startTrace(BIRD_IDENTIFICATION_TRACE);
        const stopIdentificationTrace = async (
          outcome: "success" | "failure" | "limit" | "invalid_input"
        ) => {
          await performanceService.addAttribute(
            BIRD_IDENTIFICATION_TRACE,
            "outcome",
            outcome
          );
          await performanceService.stopTrace(BIRD_IDENTIFICATION_TRACE);
        };

        if (!input.audioUri) {
          analyticsService.logEvent(EVENTS.identify_result_fail);
          await stopIdentificationTrace("invalid_input");
          if (!isStale()) {
            setIsAnalyzing(false);
            // No recording to keep — return to sound identify instead of a popup.
            if (options?.onRetrySound) options.onRetrySound();
            else navigation.replace("SoundIdentify");
          }
          return;
        }

        const isPremium = selectIsPremium(useSubscriptionStore.getState());
        if (!isPremium) {
          const allowed = await canIdentifyByMode("sound");
          if (isStale()) return;
          if (!allowed) {
            analyticsService.logEvent(EVENTS.identification_limit_reached, {
              source: "sound_crop",
            });
            analyticsService.logEvent(EVENTS.identification_limit_exceeded);
            await stopIdentificationTrace("limit");
            if (!isStale()) {
              setIsAnalyzing(false);
              setShowUpgradeSheet(true);
            }
            return;
          }
        }

        try {
          const start = await beginFreeScanAttempt(failedAttemptId.current);
          if (start.status !== "ready") {
            setIsAnalyzing(false);
            if (start.status === "blocked") setShowUpgradeSheet(true);
            return;
          }
          activeAttempt.current = start.attempt;
          failedAttemptId.current = start.attempt.id;
          if (isStale()) return;
          let possibleMatches: ReturnType<
            typeof mapIdentificationToPossibleMatch
          >[];
          let uploadedSoundUrls: string[] | undefined;
          let uploadedImageUrls: string[] | undefined;

          if (input.cropDurationSec != null) {
            let croppedUri: string;
            try {
              croppedUri = await cropPcm16WavFile(
                await ensureLocalAudioUri(input.audioUri),
                input.cropStartSec ?? 0,
                input.cropDurationSec
              );
            } catch (error) {
              throw new Error(
                `Could not prepare recording for upload: ${String(error)}`
              );
            }
            if (isStale()) return;
            input = { ...input, audioUri: croppedUri, cropStartSec: 0 };
          }
          const userLocation = getIdentificationUserLocationForApi();
          const soundResult = await aiService.identifyBirdSound(
            input.audioUri,
            userLocation
          );

          if (isStale()) return;

          if (
            soundResult.matchesFoundCount === 0 ||
            !soundResult.matches?.length
          ) {
            analyticsService.logEvent(EVENTS.identify_result_fail);
            analyticsService.logEvent(EVENTS.identification_done_failure);
            analyticsService.logEvent(EVENTS.identify_result, {
              result: "fail",
            });
            await stopIdentificationTrace("failure");
            await completeFreeScanAttempt(start.attempt, "failure");
            if (isStale()) return;
            setIsAnalyzing(false);
            navigateToSoundNoMatch(input, {
              uploadedSoundUrls: soundResult.soundUrls,
              uploadedImageUrls: soundResult.imageUrls,
            });
            return;
          }

          possibleMatches = soundResult.matches
            .slice(0, 5)
            .map(mapIdentificationToPossibleMatch);
          uploadedSoundUrls = soundResult.soundUrls;
          uploadedImageUrls = soundResult.imageUrls;

          analyticsService.logEvent(EVENTS.identify_result_success);
          analyticsService.logEvent(EVENTS.identification_done_success);
          analyticsService.logEvent(EVENTS.identify_result, {
            result: "success",
          });
          void stopIdentificationTrace("success");

          const thumbnailUris = possibleMatches
            .slice(0, 5)
            .map((match) => getPossibleMatchThumbnailUri(match))
            .filter((uri): uri is string => !!uri);
          // Results can render placeholders while thumbnails load. Do not hold
          // a successful sound result behind the old five-second decode gate.
          void awaitPrefetchRemoteImages(thumbnailUris, 5, 0);

          if (isStale()) return;

          await completeFreeScanAttempt(start.attempt, "success");
          if (isStale()) return;
          setIsAnalyzing(false);

          navigateToPossibleMatches(input, possibleMatches, {
            uploadedSoundUrls,
            uploadedImageUrls,
          });

          void (async () => {
            rescheduleInactivityNotifications().catch(() => undefined);
            const lifetimeCount = await incrementLifetimeIdentificationCount();
            if (isIdentificationMilestone(lifetimeCount)) {
              await setPendingIdentificationMilestone(lifetimeCount);
            }
          })();
        } catch (error) {
          console.warn("Sound identification error:", error);
          analyticsService.logEvent(EVENTS.identify_result_fail);
          analyticsService.logEvent(EVENTS.identification_done_failure);
          analyticsService.logEvent(EVENTS.identify_result, { result: "fail" });
          await stopIdentificationTrace("failure");
          const kind = classifySoundIdentifyError(error);
          if (kind === "noBird") {
            if (activeAttempt.current) {
              await completeFreeScanAttempt(activeAttempt.current, "failure");
              activeAttempt.current = null;
            }
            if (!isStale()) {
              setIsAnalyzing(false);
              navigateToSoundNoMatch(input);
            }
            return;
          }
          if (!isStale()) {
            setIsAnalyzing(false);
            setSoundError(kind);
          }
        }
      } catch (error) {
        const kind = classifySoundIdentifyError(error);
        if (!isStale()) {
          setIsAnalyzing(false);
          if (kind === "noBird") {
            navigateToSoundNoMatch(input);
          } else {
            setSoundError(kind);
          }
        }
      } finally {
        startingRef.current = false;
        if (activeAttempt.current) cancelFreeScanAttempt(activeAttempt.current);
        activeAttempt.current = null;
      }
    },
    [
      navigateToPossibleMatches,
      navigateToSoundNoMatch,
      navigation,
      options?.onRetrySound,
    ]
  );

  const cancelAnalysis = useCallback(() => {
    runIdRef.current += 1;
    setIsAnalyzing(false);
    setLoadingPhase("analyzing");
  }, []);

  const retryFromStart = useCallback(() => {
    setSoundError(null);
    if (options?.onRetrySound) {
      options.onRetrySound();
      return;
    }
    navigation.replace("SoundIdentify");
  }, [navigation, options?.onRetrySound]);

  const retrySameRecording = useCallback(() => {
    const input = lastInputRef.current;
    setSoundError(null);
    if (!input) {
      retryFromStart();
      return;
    }
    void startIdentification(input);
  }, [retryFromStart, startIdentification]);

  const dismissSoundError = useCallback(() => {
    setSoundError(null);
  }, []);

  return {
    isAnalyzing,
    loadingPhase,
    soundError,
    showUpgradeSheet,
    startIdentification,
    cancelAnalysis,
    retryFromStart,
    retrySameRecording,
    dismissSoundError,
    closeUpgradeSheet: () => setShowUpgradeSheet(false),
    openUpgrade: () => {
      analyticsService.logEvent(EVENTS.identification_limit_upgrade_click, {
        source: "sound_crop",
      });
      setShowUpgradeSheet(false);
      navigateToSubscriptionMain();
    },
  };
}
