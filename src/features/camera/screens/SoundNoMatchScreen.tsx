/**
 * Sound identification — no matches (Figma 8890:125343 / 8890:125344).
 * Full screen (not a popup). Try Again re-analyzes on this same screen.
 */

import { AppImage } from "@/components/AppImage";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
  ScrollView,
} from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { useFocusEffect } from "@react-navigation/native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  DetailsMoreReportDark,
  DetailsMoreReportLight,
  DetailsMoreShareDark,
  DetailsMoreShareLight,
  Images,
} from "../../../assets";
import { Text, NavBackIcon } from "../../../atoms";
import { APP_COLORS } from "../../../config/colors";
import { CAMERA_STRINGS } from "../../../config/strings/camera.strings";
import { FONTS } from "../../../common/typography";
import { Radius } from "../../../design";
import { useTheme, useIsDark } from "../../../hooks/useTheme";
import { useToast } from "../../../hooks/useToast";
import { useBackHandler } from "../../../utils/backHandler";
import { CameraStackParamList } from "../../../navigation/types";
import { FindYourBirdBackground } from "../../bird-personality/components/FindYourBirdBackground";
import { IdentificationLocationBanner } from "../components/IdentificationLocationBanner";
import { SoundSampleCard } from "../components/SoundSampleCard";
import { SoundRecordingNoteCard } from "../components/SoundRecordingNoteCard";
import { useLocationToggleFlow } from "../useLocationToggleFlow";
import {
  getIdentificationUserLocationForApi,
  shouldShowLocationBannerAsGranted,
} from "../locationToggle.helpers";
import { looksLikeCoordLabel } from "../resolveLocationAddress";
import { useCatalogueCardSound } from "../../catalogue/hooks/useCatalogueCardSound";
import { formatSoundStamp } from "../utils/soundCrop";
import { saveUnknownSoundRecording } from "../utils/saveSoundRecording";
import { canAddAudioGalleryClip } from "../../../services/session/audioGalleryLimit.service";
import { navigateToSubscriptionMain } from "../../../utils/navigation";
import {
  AddSoundNotePopup,
  LimitReachedBottomSheet,
} from "../../../molecules/Modal";
import { ReportModal } from "../../../molecules/ReportModal";
import { sendRatingFeedback } from "../../../services/rating/ratingFeedback.service";
import { shareBird } from "../../../utils/shareUtils";
import { aiService } from "../../../services";
import {
  useSubscriptionStore,
  selectIsPremium,
} from "../../subscription/subscription.store";
import { canIdentifyByMode } from "../../../services/session/usageLimit.service";
import {
  beginSoundScanAttempt,
  completeSoundScanAttempt,
  cancelSoundScanAttempt,
} from "../../../services/session/scanQuota";
import { newScanAttemptId } from "../../../services/session/scanAllowance";
import type { ScanAttempt } from "../../../services/session/scanAllowance";
import {
  mapIdentificationToPossibleMatch,
  getPossibleMatchThumbnailUri,
} from "../../../utils/mushroomApiMappers";
import { awaitPrefetchRemoteImages } from "../../../utils/prefetchImages";
import { analyticsService } from "../../../services/analytics/analytics.service";
import { EVENTS } from "../../../services/analytics/analytics.events";
import { performanceService } from "../../../services/performance/performance.service";
import { rescheduleInactivityNotifications } from "../../../services/notifications/scheduledNotifications.service";
import {
  incrementLifetimeIdentificationCount,
  isIdentificationMilestone,
} from "../../../services/session/identificationMilestone.service";
import { setPendingIdentificationMilestone } from "../../../services/session/identificationMilestonePending.service";
import { useIdentificationResultsStore } from "../identificationResults.store";
import { resetCameraStackToResults } from "../identifyCameraNavigation";
import {
  classifySoundIdentifyError,
  type SoundIdentifyErrorKind,
} from "../utils/classifySoundIdentifyError";
import {
  NoiseTooHighModal,
  SoundIdentifyRetryableErrorModal,
} from "../components/BirdSoundErrorModals";

const copy = CAMERA_STRINGS.sound;
const noMatchCopy = copy.noMatch;
const LIST_PADDING = 20;
const BIRD_IDENTIFICATION_TRACE = "bird_identification";

type Route = RouteProp<CameraStackParamList, "SoundNoMatch">;
type Nav = NativeStackNavigationProp<CameraStackParamList, "SoundNoMatch">;

export const SoundNoMatchScreen: React.FC = () => {
  const theme = useTheme();
  const colors = theme.colors;
  const isDark = useIsDark();
  const { showToast } = useToast();
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const isPremium = useSubscriptionStore(selectIsPremium);

  const audioUri = route.params.audioUri;
  const audioDurationSec = route.params.audioDurationSec ?? 0;
  const recordedAt = route.params.recordedAt ?? Date.now();
  const [uploadedSoundUrls, setUploadedSoundUrls] = useState(
    () => route.params.uploadedSoundUrls ?? []
  );
  const [uploadedImageUrls, setUploadedImageUrls] = useState(
    () => route.params.uploadedImageUrls ?? []
  );

  const [showMenu, setShowMenu] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showAddNote, setShowAddNote] = useState(false);
  const [savingRecording, setSavingRecording] = useState(false);
  const [recordingNote, setRecordingNote] = useState("");
  const [savedToUnknown, setSavedToUnknown] = useState(false);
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
  const startingRef = useRef(false);

  const { playingId, toggleSound } = useCatalogueCardSound();
  const {
    location,
    locationLabel,
    permissionGranted: locationPermissionGranted,
    handleToggleOn,
    openCustomLocationSheet,
    syncPermission,
  } = useLocationToggleFlow();

  const showLocationAsGranted = shouldShowLocationBannerAsGranted(
    locationPermissionGranted,
    location
  );
  const soundStamp = formatSoundStamp(new Date(recordedAt));
  const soundPlace =
    showLocationAsGranted &&
    locationLabel?.trim() &&
    !looksLikeCoordLabel(locationLabel)
      ? locationLabel.trim()
      : showLocationAsGranted
      ? CAMERA_STRINGS.location.detectingLocation
      : undefined;

  useFocusEffect(
    useCallback(() => {
      void syncPermission();
    }, [syncPermission])
  );

  useEffect(
    () => () => {
      runIdRef.current += 1;
      if (activeAttempt.current) cancelSoundScanAttempt(activeAttempt.current);
      activeAttempt.current = null;
    },
    []
  );

  const returnTo = route.params.returnTo;

  const cancelAnalysis = useCallback(() => {
    runIdRef.current += 1;
    startingRef.current = false;
    setIsAnalyzing(false);
    setLoadingPhase("analyzing");
    if (activeAttempt.current) {
      cancelSoundScanAttempt(activeAttempt.current);
      activeAttempt.current = null;
    }
  }, []);

  const handleBack = useCallback(() => {
    if (isAnalyzing) {
      cancelAnalysis();
      return;
    }
    if (returnTo?.tab === "Home") {
      navigation.getParent()?.navigate("Home", { screen: "AudioGallery" });
      return;
    }
    if (navigation.getState().index > 0) navigation.goBack();
    else navigation.replace("SoundIdentify");
  }, [navigation, returnTo, isAnalyzing, cancelAnalysis]);

  useBackHandler({
    enabled: showMenu,
    priority: 10,
    onBackPress: () => {
      setShowMenu(false);
      return true;
    },
  });

  useBackHandler({
    enabled: true,
    onBackPress: () => {
      handleBack();
      return true;
    },
    priority: 5,
  });

  const handleTryAgain = useCallback(async () => {
    if (!showLocationAsGranted || startingRef.current || !audioUri) return;

    startingRef.current = true;
    const runId = ++runIdRef.current;
    const isStale = () => runIdRef.current !== runId;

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

    try {
      if (!isPremium) {
        const allowed = await canIdentifyByMode("sound");
        if (isStale()) return;
        if (!allowed) {
          analyticsService.logEvent(EVENTS.identification_limit_reached, {
            source: "sound_no_match_retry",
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

      const start = await beginSoundScanAttempt(newScanAttemptId());
      if (isStale()) {
        if (start.status === "ready") cancelSoundScanAttempt(start.attempt);
        return;
      }
      if (start.status !== "ready") {
        setIsAnalyzing(false);
        if (start.status === "blocked") setShowUpgradeSheet(true);
        return;
      }
      activeAttempt.current = start.attempt;

      const userLocation = getIdentificationUserLocationForApi();
      const soundResult = await aiService.identifyBirdSound(
        audioUri,
        userLocation
      );
      if (isStale()) return;

      if (
        soundResult.matchesFoundCount === 0 ||
        !soundResult.matches?.length
      ) {
        analyticsService.logEvent(EVENTS.identify_result_fail);
        analyticsService.logEvent(EVENTS.identification_done_failure);
        analyticsService.logEvent(EVENTS.identify_result, { result: "fail" });
        await stopIdentificationTrace("failure");
        await completeSoundScanAttempt(start.attempt, "failure");
        activeAttempt.current = null;
        if (isStale()) return;
        if (soundResult.soundUrls?.length) {
          setUploadedSoundUrls(soundResult.soundUrls);
        }
        if (soundResult.imageUrls?.length) {
          setUploadedImageUrls(soundResult.imageUrls);
        }
        useIdentificationResultsStore.getState().setResults([], undefined, {
          uploadedSoundUrls: soundResult.soundUrls,
          uploadedImageUrls: soundResult.imageUrls,
        });
        setIsAnalyzing(false);
        setLoadingPhase("analyzing");
        return;
      }

      const possibleMatches = soundResult.matches.map(
        mapIdentificationToPossibleMatch
      );
      analyticsService.logEvent(EVENTS.identify_result_success);
      analyticsService.logEvent(EVENTS.identification_done_success);
      analyticsService.logEvent(EVENTS.identify_result, { result: "success" });
      void stopIdentificationTrace("success");

      const thumbnailUris = possibleMatches
        .slice(0, 5)
        .map((match) => getPossibleMatchThumbnailUri(match))
        .filter((uri): uri is string => !!uri);
      void awaitPrefetchRemoteImages(thumbnailUris, 5, 0);

      if (isStale()) return;
      await completeSoundScanAttempt(start.attempt, "success");
      activeAttempt.current = null;
      if (isStale()) return;

      setLoadingPhase("preparing");
      useIdentificationResultsStore.getState().setResults(
        possibleMatches,
        undefined,
        {
          uploadedSoundUrls: soundResult.soundUrls,
          uploadedImageUrls: soundResult.imageUrls,
        }
      );
      resetCameraStackToResults(navigation, "OtherPossibleMatches", {
        title: CAMERA_STRINGS.results.possibleMatchesHeading,
        matches: possibleMatches,
        fromSound: true,
        returnTo,
        audioUri,
        audioDurationSec,
        recordedAt,
      });

      void (async () => {
        rescheduleInactivityNotifications().catch(() => undefined);
        const lifetimeCount = await incrementLifetimeIdentificationCount();
        if (isIdentificationMilestone(lifetimeCount)) {
          await setPendingIdentificationMilestone(lifetimeCount);
        }
      })();
    } catch (error) {
      console.warn("Sound no-match retry error:", error);
      analyticsService.logEvent(EVENTS.identify_result_fail);
      analyticsService.logEvent(EVENTS.identification_done_failure);
      analyticsService.logEvent(EVENTS.identify_result, { result: "fail" });
      await stopIdentificationTrace("failure");
      const kind = classifySoundIdentifyError(error);
      if (activeAttempt.current) {
        if (kind === "noBird") {
          await completeSoundScanAttempt(activeAttempt.current, "failure");
        } else {
          cancelSoundScanAttempt(activeAttempt.current);
        }
        activeAttempt.current = null;
      }
      if (isStale()) return;
      setIsAnalyzing(false);
      setLoadingPhase("analyzing");
      // Stay on this no-match screen for genuine empty results; only surface
      // noise/network popups for recoverable technical failures.
      if (kind === "noBird") return;
      setSoundError(kind);
    } finally {
      startingRef.current = false;
      if (activeAttempt.current) {
        cancelSoundScanAttempt(activeAttempt.current);
        activeAttempt.current = null;
      }
    }
  }, [
    showLocationAsGranted,
    audioUri,
    isPremium,
    navigation,
    returnTo,
    audioDurationSec,
    recordedAt,
  ]);

  const handleSaveRecording = useCallback(() => {
    const uploaded =
      uploadedSoundUrls.find(
        (uri) => typeof uri === "string" && /^https?:\/\//i.test(uri.trim())
      ) ?? "";
    if (!uploaded) {
      showToast(
        "The recording could not be saved. Please identify again.",
        "error"
      );
      return;
    }
    setShowAddNote(true);
  }, [uploadedSoundUrls, showToast]);

  const handleNoteContinue = useCallback(
    async (note: string) => {
      if (savingRecording) return;
      const uploaded =
        uploadedSoundUrls.find(
          (uri) => typeof uri === "string" && /^https?:\/\//i.test(uri.trim())
        ) ?? "";
      const imageUrls = uploadedImageUrls.filter((uri) =>
        /^https?:\/\//i.test(uri.trim())
      );
      if (!uploaded || !imageUrls.length) {
        showToast("Could not save this recording.", "error");
        return;
      }
      const allowed = await canAddAudioGalleryClip();
      if (!allowed) {
        navigateToSubscriptionMain();
        return;
      }
      try {
        setSavingRecording(true);
        await saveUnknownSoundRecording({
          uploadedSoundUrl: uploaded,
          note,
          imageUrls,
        });
        setRecordingNote(note);
        setSavedToUnknown(true);
        setShowAddNote(false);
        showToast(copy.savedToUnknown, "success");
      } catch (error) {
        showToast(
          error instanceof Error
            ? error.message
            : "Could not save this recording.",
          "error"
        );
      } finally {
        setSavingRecording(false);
      }
    },
    [savingRecording, uploadedSoundUrls, uploadedImageUrls, showToast]
  );

  const handleShare = useCallback(async () => {
    setShowMenu(false);
    try {
      await shareBird("Bird recording", undefined, uploadedImageUrls[0]);
    } catch {
      showToast("Failed to open share", "error");
    }
  }, [uploadedImageUrls, showToast]);

  return (
    <>
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <FindYourBirdBackground />
        <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
          <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
          <View style={styles.header}>
            <TouchableOpacity
              onPress={handleBack}
              style={styles.headerIcon}
              activeOpacity={0.7}
            >
              <NavBackIcon color={colors.textPrimary} />
            </TouchableOpacity>
            <View style={styles.headerSpacer} />
            <TouchableOpacity
              onPress={() => setShowMenu((open) => !open)}
              style={styles.headerIcon}
              activeOpacity={0.7}
              accessibilityLabel="More options"
            >
              <MaterialIcons
                name="more-horiz"
                size={24}
                color={colors.textPrimary}
              />
            </TouchableOpacity>
          </View>

          {showMenu ? (
            <View
              style={[StyleSheet.absoluteFillObject, styles.menuOverlay]}
              pointerEvents="box-none"
            >
              <Pressable
                style={StyleSheet.absoluteFillObject}
                onPress={() => setShowMenu(false)}
              />
              <View
                style={[
                  styles.menu,
                  {
                    backgroundColor: isDark
                      ? colors.surfacePrimary
                      : APP_COLORS.surfaceWhite,
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => {
                    void handleShare();
                  }}
                >
                  {isDark ? (
                    <DetailsMoreShareDark width={20} height={20} />
                  ) : (
                    <DetailsMoreShareLight width={20} height={20} />
                  )}
                  <Text
                    style={[
                      styles.menuItemLabel,
                      { color: colors.textPrimary },
                    ]}
                  >
                    Share
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => {
                    setShowMenu(false);
                    setShowReportModal(true);
                  }}
                >
                  {isDark ? (
                    <DetailsMoreReportDark width={20} height={20} />
                  ) : (
                    <DetailsMoreReportLight width={20} height={20} />
                  )}
                  <Text
                    style={[
                      styles.menuItemLabel,
                      { color: colors.textPrimary },
                    ]}
                  >
                    Report
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ flexGrow: 1 }}
          >
            <View style={styles.content}>
              {audioUri ? (
                <SoundSampleCard
                  durationSec={audioDurationSec}
                  stamp={soundStamp}
                  place={soundPlace}
                  birdCount={0}
                  audioUri={audioUri}
                  isPlaying={playingId === "user-recording"}
                  onTogglePlay={() => {
                    void toggleSound("user-recording", [audioUri]);
                  }}
                />
              ) : null}

              {!showLocationAsGranted ? (
                <IdentificationLocationBanner
                  variant="top-matches"
                  permissionGranted={false}
                  locationLabel={locationLabel}
                  prompt={noMatchCopy.enableLocationPrompt}
                  readOnly={isAnalyzing}
                  onToggleLocation={(enabled) => {
                    if (isAnalyzing) return;
                    if (enabled) void handleToggleOn();
                  }}
                  onPressLocation={() => {
                    if (!isAnalyzing) void handleToggleOn();
                  }}
                />
              ) : soundPlace ? (
                <View
                  style={[
                    styles.locationCard,
                    {
                      backgroundColor: colors.surfaceSecondary,
                      borderColor: colors.border0,
                    },
                  ]}
                >
                  <Text
                    style={[styles.locationText, { color: colors.textPrimary }]}
                  >
                    {copy.locationSpottedPrefix}
                    <Text
                      style={styles.locationLink}
                      onPress={() => {
                        if (!isAnalyzing) openCustomLocationSheet();
                      }}
                    >
                      {soundPlace}
                    </Text>
                  </Text>
                </View>
              ) : null}

              {savedToUnknown && !isAnalyzing ? (
                <SoundRecordingNoteCard
                  note={recordingNote}
                  onPressEdit={() => setShowAddNote(true)}
                />
              ) : null}

              <View style={styles.emptyWrap}>
                {isAnalyzing ? (
                  <>
                    <ActivityIndicator size="large" color={colors.primaryCTA} />
                    <Text
                      style={[
                        styles.emptyBody,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {loadingPhase === "preparing"
                        ? copy.preparingMatches
                        : "Analyzing your data... almost there, stay tuned for the final result!"}
                    </Text>
                  </>
                ) : (
                  <>
                    <AppImage
                      source={Images.soundLibraryEmptyBird}
                      style={styles.emptyArt}
                      resizeMode="contain"
                    />
                    <Text
                      style={[
                        styles.emptyTitle,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {noMatchCopy.title}
                    </Text>
                    <Text
                      style={[
                        styles.emptyBody,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {showLocationAsGranted
                        ? noMatchCopy.bodyWithLocation
                        : noMatchCopy.bodyNoLocation}
                    </Text>
                  </>
                )}
              </View>
            </View>

            {!isAnalyzing ? (
              <View style={styles.footer}>
                <TouchableOpacity
                  onPress={() => {
                    void handleTryAgain();
                  }}
                  disabled={!showLocationAsGranted}
                  activeOpacity={0.85}
                  style={[
                    styles.primaryBtn,
                    {
                      backgroundColor: showLocationAsGranted
                        ? colors.primaryCTA
                        : isDark
                        ? colors.borderSecondary
                        : "#D1D1D1",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.primaryBtnLabel,
                      {
                        color: showLocationAsGranted
                          ? "#FFFFFF"
                          : isDark
                          ? colors.textTertiary
                          : "#B0B0B0",
                      },
                    ]}
                  >
                    {noMatchCopy.tryAgain}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    void handleSaveRecording();
                  }}
                  activeOpacity={0.85}
                  style={[
                    styles.secondaryBtn,
                    {
                      borderColor: colors.border0,
                      backgroundColor: colors.surfacePrimary,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.secondaryBtnLabel,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {noMatchCopy.saveRecording}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </ScrollView>
        </SafeAreaView>
      </View>

      <ReportModal
        visible={showReportModal}
        variant="bird"
        title={copy.reportTitle}
        description={copy.reportDescription}
        onClose={() => setShowReportModal(false)}
        onSubmit={async (message) => {
          try {
            await sendRatingFeedback({
              domain: "Birds",
              message: `No matching bird from sound identification.\n${message}`,
              source: "sound_no_match_report",
            });
            showToast(copy.reportSent, "success");
          } catch {
            Alert.alert(
              "Report failed",
              "Failed to submit report. Please try again."
            );
            throw new Error("report_submit_failed");
          }
        }}
      />
      <AddSoundNotePopup
        visible={showAddNote}
        initialNote={recordingNote}
        busy={savingRecording}
        onClose={() => {
          if (!savingRecording) setShowAddNote(false);
        }}
        onContinue={(note) => {
          void handleNoteContinue(note);
        }}
      />
      <LimitReachedBottomSheet
        visible={showUpgradeSheet}
        onClose={() => {
          setShowUpgradeSheet(false);
        }}
        onUpgrade={() => {
          analyticsService.logEvent(EVENTS.identification_limit_upgrade_click, {
            source: "sound_no_match",
          });
          setShowUpgradeSheet(false);
          navigateToSubscriptionMain();
        }}
        limitType="soundIdentification"
      />
      <NoiseTooHighModal
        visible={soundError === "noise"}
        onClose={() => {
          setSoundError(null);
          navigation.replace("SoundIdentify");
        }}
        onRetry={() => {
          setSoundError(null);
          navigation.replace("SoundIdentify");
        }}
      />
      <SoundIdentifyRetryableErrorModal
        visible={soundError === "retryable"}
        onClose={() => setSoundError(null)}
        onRetry={() => {
          setSoundError(null);
          void handleTryAgain();
        }}
      />
    </>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: "hidden",
  },
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 12,
    minHeight: 52,
  },
  headerIcon: {
    width: 44,
    minHeight: 48,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  headerSpacer: {
    flex: 1,
  },
  menuOverlay: {
    zIndex: 20,
  },
  menu: {
    position: "absolute",
    top: 52,
    right: 12,
    minWidth: 180,
    borderRadius: Radius.md,
    paddingVertical: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  menuItemLabel: {
    fontFamily: FONTS.medium,
    fontSize: 16,
    marginLeft: 4,
  },
  content: {
    flexGrow: 1,
    flexShrink: 0,
    paddingHorizontal: LIST_PADDING,
    paddingTop: 8,
    gap: 16,
  },
  locationCard: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
  },
  locationText: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  locationLink: {
    color: "#007AFF",
    textDecorationLine: "underline",
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingBottom: 24,
  },
  emptyArt: {
    width: 219,
    height: 168,
  },
  emptyTitle: {
    fontFamily: FONTS.medium,
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
  },
  emptyBody: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  footer: {
    paddingHorizontal: LIST_PADDING,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 8,
  },
  primaryBtn: {
    minHeight: 48,
    paddingVertical: 10,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnLabel: {
    fontFamily: FONTS.medium,
    fontSize: 16,
    lineHeight: 24,
  },
  secondaryBtn: {
    minHeight: 48,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnLabel: {
    fontFamily: FONTS.medium,
    fontSize: 16,
    lineHeight: 24,
  },
});
