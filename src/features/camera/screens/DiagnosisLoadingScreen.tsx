import {
  soundScanQuota,
  stepScanQuota,
} from "../../../services/session/scanQuota";
import { useUnsuccessfulScanPopup } from "../../../hooks/useUnsuccessfulScanPopup";
import {
  beginFreeScanAttempt,
  completeFreeScanAttempt,
  cancelFreeScanAttempt,
} from "../../../services/session/scanQuota";
import type { ScanAttempt } from "../../../services/session/scanAllowance";
/**
 * Diagnosis Loading Screen
 * Shows image preview while analyzing with scanning animation
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import {
  useFocusEffect,
  useNavigation,
  useRoute,
  RouteProp,
} from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useBackHandler } from "../../../utils/backHandler";
import { useTheme, useIsDark } from "../../../hooks/useTheme";
import { Text, Button } from "../../../atoms";
import { Images } from "../../../assets";
import { aiService } from "../../../services";
import { CameraStackParamList } from "../../../navigation/types";
import { FindYourBirdBackground } from "../../bird-personality/components/FindYourBirdBackground";
import { AskAIScreenBackground } from "../../ask-ai/components/AskAIScreenBackground";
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
import {
  LimitReachedBottomSheet,
  AIErrorModal,
} from "../../../molecules/Modal";
import {
  SoundIdentifyRetryableErrorModal,
  NoiseTooHighModal,
} from "../components/BirdSoundErrorModals";
import { IdentificationScannerFrame } from "../components/IdentificationScannerFrame";
import { rescheduleInactivityNotifications } from "../../../services/notifications/scheduledNotifications.service";
import { spacing } from "../../../design-system/spacing";
import { useIdentificationEntryStore } from "../identificationEntry.store";
import { useIdentificationResultsStore } from "../identificationResults.store";
import { CAMERA_STRINGS } from "../../../config/strings/camera.strings";
import { fetchStepByStepMatches } from "../../discovery/utils/runStepByStepAnalysis";
import {
  classifySoundIdentifyError,
  type SoundIdentifyErrorKind,
} from "../utils/classifySoundIdentifyError";
import { resetCameraStackToResults } from "../identifyCameraNavigation";
import { ensureLocalAudioUri } from "../../../services/ai/ai.service";
import { cropPcm16WavFile } from "../utils/writePcmWav";
const navigateHomeFromDiagnosis = (
  navigation: NativeStackNavigationProp<
    CameraStackParamList,
    "DiagnosisLoading"
  >,
  isStepByStep = false
) => {
  useIdentificationEntryStore.getState().setSuppressFtueAutoNavigation(true);
  if (isStepByStep) {
    navigation.getParent()?.navigate("Home", { screen: "StepByStep" });
    return;
  }
  // Keep a completed/cancelled analysis from reopening as the active Camera tab
  // route after the user has returned Home.
  if (typeof navigation.popToTop === "function") {
    navigation.popToTop();
  }
  navigation.getParent()?.navigate("Home", { screen: "HomeMain" });
};

const BIRD_IDENTIFICATION_TRACE = "bird_identification";

type DiagnosisLoadingScreenRouteProp = RouteProp<
  CameraStackParamList,
  "DiagnosisLoading"
>;
type DiagnosisLoadingScreenNavigationProp = NativeStackNavigationProp<
  CameraStackParamList,
  "DiagnosisLoading"
>;

export const DiagnosisLoadingScreen: React.FC = () => {
  const theme = useTheme();
  const colors = theme.colors;
  const isDark = useIsDark();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<DiagnosisLoadingScreenNavigationProp>();
  const route = useRoute<DiagnosisLoadingScreenRouteProp>();
  const {
    image,
    displayImage,
    images,
    audioUri,
    identifyMode,
    cropStartSec,
    cropDurationSec,
    audioDurationSec,
    recordedAt,
  } = route.params || ({} as CameraStackParamList["DiagnosisLoading"]);
  const isSoundMode = identifyMode === "sound" || !!audioUri;
  const isStepByStepMode = identifyMode === "stepByStep";
  const modeQuota = isStepByStepMode
    ? stepScanQuota
    : isSoundMode
    ? soundScanQuota
    : null;
  const uploadImages =
    images?.length && images[0]?.uri ? images : image?.uri ? [image] : [];
  const previewImage = displayImage?.uri
    ? displayImage
    : uploadImages[0] ?? image;
  const primaryImage = isSoundMode ? undefined : previewImage;

  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorModalMessage, setErrorModalMessage] = useState<
    string | undefined
  >(undefined);
  const [soundError, setSoundError] = useState<SoundIdentifyErrorKind | null>(
    null
  );
  const [showUpgradeSheet, setShowUpgradeSheet] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState<"analyzing" | "preparing">(
    "analyzing"
  );
  const isPremium = useSubscriptionStore(selectIsPremium);
  const isMountedRef = useRef(true);
  /** Shared cancel flag: unmount, blur, Go Back, and limit/error exits. */
  const cancelledRef = useRef(false);
  useUnsuccessfulScanPopup(
    showErrorModal || soundError !== null,
    route.key,
    undefined,
    isStepByStepMode ? "stepByStep" : isSoundMode ? "sound" : "photo"
  );

  const cancelInFlightDiagnosis = useCallback(() => {
    cancelledRef.current = true;
  }, []);

  const leaveDiagnosis = useCallback(
    (stepByStep = isStepByStepMode) => {
      cancelInFlightDiagnosis();
      navigateHomeFromDiagnosis(navigation, stepByStep);
    },
    [cancelInFlightDiagnosis, navigation, isStepByStepMode]
  );

  useFocusEffect(
    useCallback(() => {
      // Keep an already-cancelled run cancelled; do not revive after blur.
      return () => {
        cancelInFlightDiagnosis();
      };
    }, [cancelInFlightDiagnosis])
  );

  useBackHandler({
    enabled: true,
    priority: 5,
    onBackPress: () => {
      leaveDiagnosis();
      return true;
    },
  });

  const retryFromDiagnosis = () => {
    setShowErrorModal(false);
    setErrorModalMessage(undefined);
    if (isStepByStepMode) {
      cancelInFlightDiagnosis();
      navigation.getParent()?.navigate("Home", {
        screen: "StepByStep",
        params: { startFresh: true },
      });
      return;
    }
    leaveDiagnosis(isStepByStepMode);
  };

  const showStepByStepFailure = (message?: string) => {
    setErrorModalMessage(message ?? CAMERA_STRINGS.error.stepByStep.message);
    setShowErrorModal(true);
  };

  const showIdentifyFailure = (error?: unknown) => {
    if (isSoundMode) {
      const kind = classifySoundIdentifyError(error);
      // Genuine no-match is always the dedicated SoundNoMatch screen (Figma
      // 8890:125343 / 8890:125344) — never the photo AIErrorModal / no-bird popup.
      if (kind === "noBird") {
        if (audioUri) {
          useIdentificationResultsStore.getState().setResults([], undefined, {});
          resetCameraStackToResults(navigation, "SoundNoMatch", {
            returnTo: route.params?.returnTo,
            audioUri,
            audioDurationSec: audioDurationSec ?? 0,
            recordedAt: recordedAt ?? Date.now(),
            cropStartSec,
            cropDurationSec,
          });
          return;
        }
        navigation.replace("SoundIdentify");
        return;
      }
      setSoundError(kind);
      return;
    }
    if (isStepByStepMode) {
      showStepByStepFailure();
      return;
    }
    setErrorModalMessage(undefined);
    setShowErrorModal(true);
  };

  const retrySoundIdentify = () => {
    setSoundError(null);
    navigation.replace("SoundIdentify");
  };

  const retrySoundSameRecording = () => {
    setSoundError(null);
    navigation.replace("DiagnosisLoading", route.params);
  };

  const navigateToPossibleMatches = (
    possibleMatches: ReturnType<typeof mapIdentificationToPossibleMatch>[],
    fromStepByStep = false,
    uploadedSoundUrls?: string[],
    uploadedImageUrls?: string[]
  ) => {
    const identificationImage = primaryImage?.uri
      ? { uri: primaryImage.uri }
      : undefined;
    // Persist before navigate so Possible Matches can paint immediately from store + params.
    useIdentificationResultsStore
      .getState()
      .setResults(possibleMatches, identificationImage, {
        uploadedSoundUrls,
        uploadedImageUrls,
      });
    const params = {
      title: CAMERA_STRINGS.results.possibleMatchesHeading,
      matches: possibleMatches,
      identificationImage,
      fromStepByStep,
      returnTo: route.params?.returnTo,
      ...(isSoundMode
        ? {
            fromSound: true as const,
            audioUri,
            audioDurationSec,
            recordedAt,
          }
        : {}),
    };
    // Always results-only so Back does not reopen CameraMain / SoundIdentify with stale media.
    resetCameraStackToResults(navigation, "OtherPossibleMatches", params);
  };

  useEffect(() => {
    isMountedRef.current = true;
    cancelledRef.current = false;
    let scanAttempt: ScanAttempt | undefined;
    const isCancelled = () => cancelledRef.current || !isMountedRef.current;

    const runDiagnosis = async () => {
      void performanceService.startTrace(BIRD_IDENTIFICATION_TRACE);
      const stopIdentificationTrace = async (
        outcome: "success" | "failure" | "limit" | "invalid_input"
      ) => {
        let timeoutId: ReturnType<typeof setTimeout> | undefined;
        try {
          await Promise.race([
            (async () => {
              await performanceService.addAttribute(
                BIRD_IDENTIFICATION_TRACE,
                "outcome",
                outcome
              );
              await performanceService.stopTrace(BIRD_IDENTIFICATION_TRACE);
            })(),
            new Promise<void>((resolve) => {
              timeoutId = setTimeout(resolve, 1500);
            }),
          ]);
        } catch (error) {
          if (__DEV__) {
            console.warn("Failed to stop identification trace:", error);
          }
        } finally {
          if (timeoutId) clearTimeout(timeoutId);
        }
      };

      if (isStepByStepMode) {
        let navigated = false;
        let failureMessage: string | undefined;
        try {
          const allowance = await stepScanQuota.begin(route.key, isPremium);
          if (allowance.status !== "ready") {
            if (allowance.status === "blocked") {
              setShowUpgradeSheet(true);
              navigated = true;
            }
            return;
          }
          scanAttempt = allowance.attempt;
          const possibleMatches = await fetchStepByStepMatches();
          if (!isCancelled())
            await stepScanQuota.complete(
              scanAttempt,
              possibleMatches.length ? "success" : "failure",
              isPremium
            );
          if (isCancelled()) return;

          if (possibleMatches.length === 0) {
            analyticsService.logEvent(EVENTS.identify_result_fail);
            analyticsService.logEvent(EVENTS.identification_done_failure);
            analyticsService.logEvent(EVENTS.identify_result, {
              result: "fail",
            });
            void stopIdentificationTrace("failure");
            return;
          }

          const thumbnailUris = possibleMatches
            .map((match) => getPossibleMatchThumbnailUri(match))
            .filter((uri): uri is string => !!uri);

          setLoadingPhase("preparing");
          void awaitPrefetchRemoteImages(thumbnailUris.slice(0, 5), 5, 0);

          if (isCancelled()) return;
          void stopIdentificationTrace("success");
          navigateToPossibleMatches(possibleMatches, true);
          navigated = true;
        } catch (error) {
          console.error("Step-by-step diagnosis error:", error);
          void stopIdentificationTrace("failure");
          failureMessage = error instanceof Error ? error.message : undefined;
        } finally {
          if (!navigated && !isCancelled()) {
            showStepByStepFailure(failureMessage);
          }
        }
        return;
      }

      if (isSoundMode) {
        if (!audioUri) {
          analyticsService.logEvent(EVENTS.identify_result_fail);
          await stopIdentificationTrace("invalid_input");
          if (!isCancelled()) showIdentifyFailure();
          return;
        }
      } else if (!uploadImages.length || !uploadImages[0]?.uri) {
        analyticsService.logEvent(EVENTS.identify_result_fail);
        analyticsService.logEvent(EVENTS.identification_done_failure);
        analyticsService.logEvent(EVENTS.identify_result, {
          result: "fail",
        });
        await stopIdentificationTrace("invalid_input");
        if (!isCancelled()) setShowErrorModal(true);
        return;
      }
      if (!isPremium) {
        const allowed = await canIdentifyByMode(
          isSoundMode ? "sound" : "photo"
        );
        if (isCancelled()) return;
        if (!allowed) {
          analyticsService.logEvent(EVENTS.identification_limit_reached, {
            source: "diagnosis_loading",
          });
          analyticsService.logEvent(EVENTS.identification_limit_exceeded);
          await stopIdentificationTrace("limit");
          if (!isCancelled()) {
            leaveDiagnosis(false);
          }
          return;
        }
      }
      try {
        const start = await (modeQuota
          ? modeQuota.begin(route.key, isPremium)
          : beginFreeScanAttempt(route.key));
        if (start.status !== "ready") {
          leaveDiagnosis(false);
          return;
        }
        scanAttempt = start.attempt;
        if (isCancelled()) return;
        let matches;
        let matchesFoundCount;
        let uploadedSoundUrls: string[] | undefined;
        let uploadedImageUrls: string[] | undefined;

        if (isSoundMode && audioUri) {
          const userLocation = getIdentificationUserLocationForApi();
          let identifyUri = audioUri;
          if (cropDurationSec != null) {
            identifyUri = await cropPcm16WavFile(
              await ensureLocalAudioUri(audioUri),
              cropStartSec ?? 0,
              cropDurationSec
            );
          }
          const soundResult = await aiService.identifyBirdSound(
            identifyUri,
            userLocation
          );
          matches = soundResult.matches;
          matchesFoundCount = soundResult.matchesFoundCount;
          uploadedSoundUrls = soundResult.soundUrls;
          uploadedImageUrls = soundResult.imageUrls;
        } else {
          const uploadUris = uploadImages
            .map((i) => i.uri)
            .filter(Boolean)
            .slice(0, 2);

          const userLocation = getIdentificationUserLocationForApi();
          const imageResult = await aiService.identifyBird(
            uploadUris,
            userLocation
          );
          matches = imageResult.matches;
          matchesFoundCount = imageResult.matchesFoundCount;
        }

        if (isCancelled()) return;

        if (matchesFoundCount === 0 || !matches?.length) {
          analyticsService.logEvent(EVENTS.identify_result_fail);
          analyticsService.logEvent(EVENTS.identification_done_failure);
          analyticsService.logEvent(EVENTS.identify_result, {
            result: "fail",
          });
          await stopIdentificationTrace("failure");
          await (modeQuota
            ? modeQuota.complete(scanAttempt, "failure", isPremium)
            : completeFreeScanAttempt(scanAttempt, "failure"));
          if (isCancelled()) return;
          if (isSoundMode && audioUri) {
            useIdentificationResultsStore.getState().setResults([], undefined, {
              uploadedSoundUrls,
              uploadedImageUrls,
            });
            resetCameraStackToResults(navigation, "SoundNoMatch", {
              returnTo: route.params?.returnTo,
              audioUri,
              audioDurationSec: audioDurationSec ?? 0,
              recordedAt: recordedAt ?? Date.now(),
              uploadedSoundUrls,
              uploadedImageUrls,
              cropStartSec,
              cropDurationSec,
            });
            return;
          }
          showIdentifyFailure();
          return;
        }
        analyticsService.logEvent(EVENTS.identify_result_success);
        analyticsService.logEvent(EVENTS.identification_done_success);
        analyticsService.logEvent(EVENTS.identify_result, {
          result: "success",
        });
        void stopIdentificationTrace("success");

        const possibleMatches = matches.map(mapIdentificationToPossibleMatch);
        const thumbnailUris = possibleMatches
          .map((match) => getPossibleMatchThumbnailUri(match))
          .filter((uri): uri is string => !!uri);

        setLoadingPhase("preparing");
        // Navigate as soon as results are ready; image decoding is not part of identification.
        void awaitPrefetchRemoteImages(thumbnailUris.slice(0, 5), 5, 0);

        if (isCancelled()) return;

        await (modeQuota
          ? modeQuota.complete(scanAttempt, "success", isPremium)
          : completeFreeScanAttempt(scanAttempt, "success"));
        if (isCancelled()) return;
        navigateToPossibleMatches(
          possibleMatches,
          false,
          uploadedSoundUrls,
          uploadedImageUrls
        );

        void (async () => {
          rescheduleInactivityNotifications().catch(() => {
            // Non-blocking; permission or channel errors are logged inside the service
          });

          const lifetimeCount = await incrementLifetimeIdentificationCount();
          if (isIdentificationMilestone(lifetimeCount)) {
            await setPendingIdentificationMilestone(lifetimeCount);
          }
        })();
      } catch (error) {
        console.error("Diagnosis error:", error);
        analyticsService.logEvent(EVENTS.identify_result_fail);
        analyticsService.logEvent(EVENTS.identification_done_failure);
        analyticsService.logEvent(EVENTS.identify_result, {
          result: "fail",
        });
        await stopIdentificationTrace("failure");
        if (!isCancelled()) showIdentifyFailure(error);
      }
    };

    void runDiagnosis()
      .catch((error) => {
        if (!isCancelled()) showIdentifyFailure(error);
      })
      .finally(() => {
        if (scanAttempt)
          (modeQuota ?? { cancel: cancelFreeScanAttempt }).cancel(scanAttempt);
      });
    return () => {
      cancelledRef.current = true;
      if (scanAttempt)
        (modeQuota ?? { cancel: cancelFreeScanAttempt }).cancel(scanAttempt);
      isMountedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per diagnosis entry
  }, []);

  return (
    <View
      style={[styles.container, { backgroundColor: colors.surfacePrimary }]}
    >
      {/* Hide loading UI when error or limit sheet is visible */}
      {!showErrorModal && !soundError && !showUpgradeSheet && (
        <>
          {isDark ? (
            <AskAIScreenBackground isDark />
          ) : (
            <FindYourBirdBackground />
          )}
          {/* Top inset only — bottom bg stays edge-to-edge; CTA pads for home indicator */}
          <SafeAreaView style={styles.safeArea} edges={["top"]}>
            <View style={styles.mainColumn}>
              <View style={styles.content}>
                {isSoundMode ? (
                  <View
                    style={[
                      styles.soundPreview,
                      { backgroundColor: `${colors.primaryCTA}14` },
                    ]}
                  >
                    <MaterialIcons
                      name="graphic-eq"
                      size={72}
                      color={colors.primaryCTA}
                    />
                  </View>
                ) : (
                  <IdentificationScannerFrame
                    imageUri={primaryImage?.uri}
                    fallbackImage={
                      isStepByStepMode ? Images.wizardFindYourBird : undefined
                    }
                    style={styles.scannerFrameWrapper}
                  />
                )}
                <View style={styles.loaderContainer}>
                  <ActivityIndicator size="large" color={colors.primaryCTA} />
                </View>
                <Text
                  variant="body"
                  size="medium"
                  color="textSecondary"
                  style={styles.text}
                >
                  {loadingPhase === "preparing"
                    ? "Preparing your top matches..."
                    : "Analyzing your data... almost there, stay tuned for the final result!"}
                </Text>
              </View>
              <View
                style={[
                  styles.bottomCtaWrap,
                  { paddingBottom: Math.max(insets.bottom, 16) },
                ]}
              >
                <Button
                  title={CAMERA_STRINGS.buttons.goBack}
                  variant="primary"
                  size="large"
                  fullWidth
                  onPress={() => leaveDiagnosis()}
                  textStyle={{ flexShrink: 0 }}
                />
              </View>
            </View>
          </SafeAreaView>
        </>
      )}

      {/* Identify error – AIErrorModal (AppPopup-style: Chat with AI | Re-take photo) */}
      <AIErrorModal
        visible={showErrorModal}
        onClose={retryFromDiagnosis}
        onRetry={retryFromDiagnosis}
        onChatWithAI={() => {
          setShowErrorModal(false);
          setErrorModalMessage(undefined);
          analyticsService.logEvent(EVENTS.ask_ai_banner_clicked, {
            source: "diagnosis",
          });
          navigation.getParent()?.getParent()?.navigate("AskAIStack", {
            screen: "AskAIMain",
          });
        }}
        retryLabel={
          isStepByStepMode ? CAMERA_STRINGS.error.stepByStep.retry : undefined
        }
        title={
          isStepByStepMode ? CAMERA_STRINGS.error.stepByStep.title : undefined
        }
        errorMessage={
          isStepByStepMode
            ? errorModalMessage ?? CAMERA_STRINGS.error.stepByStep.message
            : errorModalMessage
        }
      />

      <LimitReachedBottomSheet
        visible={showUpgradeSheet}
        onClose={() => {
          setShowUpgradeSheet(false);
          leaveDiagnosis(false);
        }}
        onUpgrade={() => {
          analyticsService.logEvent(EVENTS.identification_limit_upgrade_click, {
            source: "diagnosis_loading",
          });
          setShowUpgradeSheet(false);
          navigateToSubscriptionMain();
        }}
        limitType={
          isStepByStepMode
            ? "stepByStep"
            : isSoundMode
            ? "soundIdentification"
            : "identification"
        }
      />

      <NoiseTooHighModal
        visible={soundError === "noise"}
        onClose={retrySoundIdentify}
        onRetry={retrySoundIdentify}
      />
      <SoundIdentifyRetryableErrorModal
        visible={soundError === "retryable"}
        onClose={() => setSoundError(null)}
        onRetry={retrySoundSameRecording}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
  },
  safeArea: {
    flex: 1,
    zIndex: 1,
    backgroundColor: "transparent",
  },
  mainColumn: {
    flex: 1,
    minHeight: 0,
    zIndex: 1,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    minHeight: 0,
  },
  bottomCtaWrap: {
    alignSelf: "stretch",
    width: "100%",
    paddingHorizontal: spacing[6],
    paddingTop: 8,
    flexShrink: 0,
  },
  scannerFrameWrapper: {
    marginBottom: 24,
  },
  soundPreview: {
    width: 280,
    height: 280,
    borderRadius: 140,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  loaderContainer: {
    marginBottom: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  text: {
    textAlign: "center",
    paddingHorizontal: 32,
    lineHeight: 22,
    maxWidth: 320,
  },
  promoTitle: {
    marginBottom: 8,
  },
  promoSubtitle: {
    marginBottom: 24,
    lineHeight: 22,
  },
  promoButton: {
    width: "100%",
    marginBottom: 12,
  },
  promoButtonSecondary: {
    width: "100%",
  },
});
