import { ChooseMethodPopup } from "../../../molecules/Modal/ChooseMethodPopup";
import { useIsFocused } from "@react-navigation/native";
import { useFreeScanPromptSurface } from "../../../hooks/useFreeScanPromptSurface";
/**
 * Recorded-sound crop + identify UI (shared by SoundIdentify crop phase and SoundCrop route).
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  View,
  ScrollView,
} from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Text, NavBackIcon, Toggle } from "../../../atoms";
import { LimitReachedBottomSheet } from "../../../molecules/Modal";
import { FONTS } from "../../../common/typography";
import { CAMERA_STRINGS } from "../../../config/strings/camera.strings";
import { HIT_SLOP } from "../../../constants/uiConstants";
import { useTheme } from "../../../hooks/useTheme";
import { CameraStackParamList } from "../../../navigation/types";
import {
  NoiseTooHighModal,
  SoundIdentifyRetryableErrorModal,
} from "../components/BirdSoundErrorModals";
import { RecordedSoundPreview } from "../components/RecordedSoundPreview";
import {
  MAX_SOUND_IDENTIFY_SECONDS,
  meetsMinRecordingDuration,
} from "../constants/soundRecording.constants";
import { useSoundIdentificationFlow } from "../hooks/useSoundIdentificationFlow";
import { useLocationToggleFlow } from "../useLocationToggleFlow";
import { shouldShowLocationBannerAsGranted } from "../locationToggle.helpers";
import { looksLikeCoordLabel } from "../resolveLocationAddress";
import { useSoundRecordingSpectrogramStore } from "../soundRecordingSpectrogram.store";
import { soundRecordingService } from "../../../services/audio/soundRecording.service";
import { soundPerfRender } from "../utils/soundPerf";
import { useBackHandler } from "../../../utils/backHandler";
import type { OtherPossibleMatchesReturnTo } from "../../../navigation/types";
import {
  SOUND_CROP_DURATIONS,
  defaultSoundCropChip,
  clampSoundCropStart,
  formatSoundCropActionLabel,
  formatSoundStamp,
  isSoundCropChipAvailable,
  resolveSoundCropWindow,
  type SoundCropDuration,
} from "../utils/soundCrop";

export type SoundCropSession = {
  audioUri: string;
  durationSec: number;
  recordedAt: number;
};

type Nav = NativeStackNavigationProp<CameraStackParamList>;

type Props = {
  session: SoundCropSession;
  previewOnly?: boolean;
  navigation: Nav;
  onBack: () => void;
  onRetrySound?: () => void;
  /** Library Unknown re-identify — results Back returns to AudioGallery. */
  returnTo?: OtherPossibleMatchesReturnTo;
};

const copy = CAMERA_STRINGS.sound;

export function SoundRecordingCropContent({
  session,
  previewOnly = false,
  navigation,
  onBack,
  onRetrySound,
  returnTo,
}: Props) {
  const [showMethods, setShowMethods] = useState(false);
  const [cropEnabled, setCropEnabled] = useState(!previewOnly);
  soundPerfRender("SoundRecordingCropContent");
  const { audioUri, durationSec, recordedAt } = session;
  useFreeScanPromptSurface(useIsFocused());
  const theme = useTheme();
  const colors = theme.colors;
  const isDark = theme.mode === "dark";
  const spectrogramColumns = useSoundRecordingSpectrogramStore(
    (s) => s.columns
  );

  const {
    location,
    locationLabel,
    permissionGranted,
    handleToggleOn,
    openCustomLocationSheet,
  } = useLocationToggleFlow();
  const locationOn = shouldShowLocationBannerAsGranted(
    permissionGranted,
    location
  );

  const {
    isAnalyzing,
    loadingPhase,
    soundError,
    showUpgradeSheet,
    startIdentification,
    cancelAnalysis,
    retryFromStart,
    retrySameRecording,
    dismissSoundError,
    closeUpgradeSheet,
    openUpgrade,
  } = useSoundIdentificationFlow(navigation, { onRetrySound, returnTo });

  // While analyzing, Android Back cancels and stays on crop (does not abandon to entry).
  useBackHandler({
    enabled: isAnalyzing,
    priority: 15,
    onBackPress: () => {
      cancelAnalysis();
      return true;
    },
  });

  const [chip, setChip] = useState<SoundCropDuration | null>(() => defaultSoundCropChip(durationSec));
  const [startSec, setStartSec] = useState(0);

  const windowSec = useMemo(() => {
    if (!chip) return durationSec;
    return resolveSoundCropWindow(chip, durationSec, startSec).windowSec;
  }, [chip, durationSec, startSec]);

  const clampedStart = useMemo(
    () => clampSoundCropStart(startSec, windowSec, durationSec),
    [startSec, windowSec, durationSec]
  );

  const selectChip = (next: SoundCropDuration) => {
    if (isAnalyzing || !isSoundCropChipAvailable(next, durationSec)) return;
    setChip(next);
    setStartSec(0);
  };

  const canIdentify =
    meetsMinRecordingDuration(durationSec) &&
    chip != null &&
    isSoundCropChipAvailable(chip, durationSec);

  const goIdentify = () => {
    if (!canIdentify || isAnalyzing || chip == null) return;
    void soundRecordingService.stopPlayback();
    setPreviewing(false);
    const identifyDuration = Math.min(windowSec, MAX_SOUND_IDENTIFY_SECONDS);
    void startIdentification({
      audioUri,
      audioDurationSec: identifyDuration,
      recordedAt,
      cropStartSec: clampedStart,
      cropDurationSec: identifyDuration,
    });
  };

  const handleHeaderBack = () => {
    if (isAnalyzing) {
      cancelAnalysis();
      return;
    }
    onBack();
  };

  const stamp = formatSoundStamp(new Date(recordedAt));
  const place =
    locationOn &&
    locationLabel?.trim() &&
    !looksLikeCoordLabel(locationLabel)
      ? locationLabel.trim()
      : locationOn
      ? CAMERA_STRINGS.location.detectingLocation
      : copy.noLocation;
  const [previewing, setPreviewing] = useState(false);
  const [resumeFromSec, setResumeFromSec] = useState<number | null>(null);
  const playStartedAtMsRef = useRef<number | null>(null);
  const playStartedFromSecRef = useRef(0);
  const selectionKey = `${audioUri}:${clampedStart.toFixed(
    2
  )}:${windowSec.toFixed(2)}`;
  const selectionKeyRef = useRef(selectionKey);

  useEffect(() => {
    return () => {
      void soundRecordingService.stopPlayback();
    };
  }, []);

  useEffect(() => {
    if (selectionKeyRef.current === selectionKey) return;
    selectionKeyRef.current = selectionKey;
    setPreviewing(false);
    setResumeFromSec(null);
    playStartedAtMsRef.current = null;
    void soundRecordingService.stopPlayback();
  }, [selectionKey]);

  const togglePreview = () => {
    if (isAnalyzing) return;
    const windowStart = cropEnabled ? clampedStart : 0;
    const endSec = cropEnabled
      ? Math.min(durationSec, clampedStart + windowSec)
      : durationSec;
    if (previewing) {
      const elapsed =
        playStartedAtMsRef.current != null
          ? (Date.now() - playStartedAtMsRef.current) / 1000
          : 0;
      const pausedAt = Math.min(
        endSec,
        Math.max(windowStart, playStartedFromSecRef.current + elapsed)
      );
      playStartedAtMsRef.current = null;
      setResumeFromSec(pausedAt < endSec - 0.1 ? pausedAt : null);
      setPreviewing(false);
      void soundRecordingService.stopPlayback();
      return;
    }
    const startAt =
      resumeFromSec != null &&
      resumeFromSec >= windowStart &&
      resumeFromSec < endSec - 0.1
        ? resumeFromSec
        : windowStart;
    playStartedFromSecRef.current = startAt;
    playStartedAtMsRef.current = Date.now();
    setResumeFromSec(startAt);
    setPreviewing(true);
    void soundRecordingService
      .play(audioUri, {
        startSec: startAt,
        endSec,
        onEnd: () => {
          playStartedAtMsRef.current = null;
          setResumeFromSec(null);
          setPreviewing(false);
        },
      })
      .catch(() => {
        playStartedAtMsRef.current = null;
        setResumeFromSec(null);
        setPreviewing(false);
      });
  };

  const actionLabel = isAnalyzing
    ? loadingPhase === "preparing"
      ? copy.preparingMatches
      : copy.analysing
    : formatSoundCropActionLabel(
        windowSec,
        durationSec,
        copy.useCroppedRecording,
        copy.useCroppedRecording
      );

  return (
    <>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleHeaderBack}
          style={styles.headerBtn}
          hitSlop={HIT_SLOP.CLOSE}
          accessibilityLabel={isAnalyzing ? "Cancel analysis" : "Back"}
        >
          <NavBackIcon color={colors.textPrimary} size={24} />
        </TouchableOpacity>
        <View style={styles.headerBtn} />
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={styles.body}>
          <View style={isDark ? styles.darkCopy : styles.lightCopy}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {copy.recordedSound}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {cropEnabled
                ? copy.cropBody
                : "Listen to your recording. Try again to choose an identification method."}
            </Text>
          </View>

          {cropEnabled && (
            <View style={styles.chips}>
              {SOUND_CROP_DURATIONS
                .filter((item) => isSoundCropChipAvailable(item, durationSec))
                .map((item) => {
                  const selected = chip === item;
                  return (
                    <TouchableOpacity
                      key={item}
                      onPress={() => selectChip(item)}
                      disabled={isAnalyzing}
                      style={[
                        styles.chip,
                        {
                          borderColor: selected
                            ? colors.primaryCTA
                            : isDark
                            ? "#B0B0B0"
                            : colors.border0,
                          backgroundColor: selected
                            ? colors.primaryCTA
                            : "transparent",
                          opacity: isAnalyzing ? 0.4 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipLabel,
                          {
                            color: selected
                              ? colors.onPrimary
                              : colors.textPrimary,
                          },
                        ]}
                      >
                        {item}s
                      </Text>
                    </TouchableOpacity>
                  );
                })}
            </View>
          )}
          <RecordedSoundPreview
            selectionEnabled={cropEnabled}
            audioUri={audioUri}
            columns={spectrogramColumns}
            durationSec={durationSec}
            windowSec={cropEnabled ? windowSec : durationSec}
            selectionStartSec={clampedStart}
            resumeFromSec={resumeFromSec}
            isPlaying={previewing}
            disabled={isAnalyzing}
            onTogglePlay={togglePreview}
            onSelectionStartChange={setStartSec}
          />

          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            {stamp} • {place}
          </Text>

          {!locationOn ? (
            <View
              style={[
                styles.locationCard,
                { backgroundColor: colors.surfaceSecondary },
                isDark && [
                  styles.darkLocationCard,
                  { borderColor: colors.borderPrimary },
                ],
              ]}
            >
              <Text
                style={[styles.locationCopy, { color: colors.textPrimary }]}
              >
                {copy.enableLocation}
              </Text>
              <Toggle
                value={false}
                trackColor={isDark ? { inactive: "#B0B0B0" } : undefined}
                thumbColor={isDark ? { inactive: "#FFFFFF" } : undefined}
                onToggle={(on) => {
                  if (on) handleToggleOn();
                }}
              />
            </View>
          ) : (
            <TouchableOpacity
              style={[
                styles.locationCard,
                { backgroundColor: colors.surfaceSecondary },
                isDark && [
                  styles.darkLocationCard,
                  { borderColor: colors.borderPrimary },
                ],
              ]}
              onPress={() => openCustomLocationSheet()}
              activeOpacity={0.85}
              disabled={isAnalyzing}
            >
              <Text
                style={[styles.locationCopy, { color: colors.textPrimary }]}
              >
                {copy.locationSpottedPrefix}
                <Text style={styles.locationLink}>{place}</Text>
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.footer}>
          {isAnalyzing ? (
            <View style={styles.analysingRow}>
              <ActivityIndicator color={colors.primaryCTA} />
              <Text
                style={[styles.analysingText, { color: colors.textPrimary }]}
              >
                {actionLabel}
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              style={[
                styles.cta,
                { backgroundColor: colors.primaryCTA },
                !canIdentify && styles.ctaDisabled,
              ]}
              onPress={cropEnabled ? goIdentify : () => setShowMethods(true)}
              disabled={cropEnabled && !canIdentify}
              activeOpacity={0.85}
            >
              <Text style={[styles.ctaLabel, { color: colors.onPrimary }]}>
                {cropEnabled ? copy.identifyBird : "Try again"}
              </Text>
            </TouchableOpacity>
          )}
          {!isAnalyzing && cropEnabled ? (
            <Text style={[styles.subCta, { color: colors.textSecondary }]}>
              {actionLabel}
            </Text>
          ) : null}
        </View>
      </ScrollView>
      <ChooseMethodPopup
        visible={showMethods}
        onClose={() => setShowMethods(false)}
        onSelectSound={() => {
          setShowMethods(false);
          setCropEnabled(true);
        }}
        onSelectPhoto={() => {
          setShowMethods(false);
          navigation.navigate("CameraMain");
        }}
        onSelectStepByStep={() => {
          setShowMethods(false);
          navigation.getParent()?.navigate("Home", {
            screen: "StepByStep",
            params: { startFresh: true },
          });
        }}
      />
      <LimitReachedBottomSheet
        visible={showUpgradeSheet}
        onClose={closeUpgradeSheet}
        onUpgrade={openUpgrade}
        limitType="soundIdentification"
      />
      <NoiseTooHighModal
        visible={soundError === "noise"}
        onClose={retryFromStart}
        onRetry={retryFromStart}
      />
      <SoundIdentifyRetryableErrorModal
        visible={soundError === "retryable"}
        onClose={dismissSoundError}
        onRetry={retrySameRecording}
      />
    </>
  );
}

const styles = StyleSheet.create({
  darkCopy: { width: "100%", gap: 8 },
  lightCopy: { width: "100%", gap: 16 },
  /** Dark: theme surface-secondary + border-primary (Figma 9380:171315 radius/border, dark tokens). */
  darkLocationCard: {
    marginTop: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    minHeight: 52,
  },
  headerBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 16,
    alignItems: "center",
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 20,
    lineHeight: 28,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: -0.16,
    textAlign: "center",
  },
  noPhotoNote: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  chips: {
    flexDirection: "row",
    gap: 8,
  },
  chip: {
    minWidth: 36,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  chipLabel: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  meta: {
    fontFamily: FONTS.regular,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: -0.16,
  },
  locationCard: {
    width: "100%",
    minHeight: 48,
    borderRadius: 12,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  locationCopy: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  locationLink: {
    color: "#007AFF",
    textDecorationLine: "underline",
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
    alignItems: "center",
  },
  cta: {
    width: "100%",
    height: 44,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaDisabled: {
    opacity: 0.45,
  },
  ctaLabel: {
    fontFamily: FONTS.medium,
    fontSize: 16,
    lineHeight: 24,
  },
  subCta: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16,
    textAlign: "center",
  },
  analysingRow: {
    width: "100%",
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  analysingText: {
    fontFamily: FONTS.medium,
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
  },
});
