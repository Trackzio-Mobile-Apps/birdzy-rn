import CropGripDark from "../../../assets/dark/figma/sound_crop_grip.svg";
/**
 * Post-recording waveform. Selected range is highlighted; tap plays that range.
 */

import React, { useEffect } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { Text } from "../../../atoms";
import { FONTS } from "../../../common/typography";
import { CAMERA_STRINGS } from "../../../config/strings/camera.strings";
import { useIsDark, useTheme } from "../../../hooks/useTheme";
import { formatSoundMmSs } from "../utils/soundCrop";
import { LiveSpectrogramCropOverlay } from "./LiveSpectrogramCropOverlay";
import { LiveSpectrogramView } from "./LiveSpectrogramView";
import { SoundPlayButton } from "./SoundPlayButton";

const HANDLE_COLOR = "#F2546A";
const TRACK_HEIGHT = 100;

type Props = {
  columns: number[][];
  selectionEnabled?: boolean;
  durationSec: number;
  windowSec: number;
  selectionStartSec: number;
  resumeFromSec?: number | null;
  isPlaying: boolean;
  audioUri?: string;
  disabled?: boolean;
  onTogglePlay: () => void;
  onSelectionStartChange: (startSec: number) => void;
};

const copy = CAMERA_STRINGS.sound;

export function RecordedSoundPreview({
  columns,
  selectionEnabled = true,
  durationSec,
  windowSec,
  selectionStartSec,
  resumeFromSec = null,
  isPlaying,
  audioUri: _audioUri,
  disabled = false,
  onTogglePlay,
  onSelectionStartChange,
}: Props) {
  const theme = useTheme();
  const isDark = useIsDark();
  const colors = theme.colors;
  const renderedTrackHeight = isDark ? 100 : TRACK_HEIGHT;
  const trackBg = isDark ? "#2C2C30" : "#ECECEF";
  // Waveform colors, kept with the commented bar renderer.
  // const idleBar = isDark ? "rgba(255,255,255,0.38)" : "#C5C5CC";
  // const selectedBar = colors.primaryCTA;

  const startRatio = useSharedValue(ratio(selectionStartSec, durationSec));
  const endRatio = useSharedValue(
    ratio(selectionStartSec + windowSec, durationSec)
  );
  const playheadRatio = useSharedValue(ratio(selectionStartSec, durationSec));
  const trackWidth = useSharedValue(1);
  const dragOrigin = useSharedValue(0);
  const dragging = useSharedValue(false);

  useEffect(() => {
    const windowEndSec = Math.min(durationSec, selectionStartSec + windowSec);
    const startSec =
      resumeFromSec != null &&
      resumeFromSec >= selectionStartSec &&
      resumeFromSec < windowEndSec
        ? resumeFromSec
        : selectionStartSec;
    const start = ratio(startSec, durationSec);
    if (!isPlaying) {
      cancelAnimation(playheadRatio);
      playheadRatio.value = start;
      return;
    }
    const end = ratio(windowEndSec, durationSec);
    const remainingSec = Math.max(0.05, windowEndSec - startSec);
    cancelAnimation(playheadRatio);
    playheadRatio.value = start;
    playheadRatio.value = withTiming(end, {
      duration: Math.round(remainingSec * 1000),
      easing: Easing.linear,
    });
    return () => {
      cancelAnimation(playheadRatio);
    };
  }, [
    durationSec,
    isPlaying,
    playheadRatio,
    resumeFromSec,
    selectionStartSec,
    windowSec,
  ]);

  useEffect(() => {
    if (dragging.value) return;
    startRatio.value = ratio(selectionStartSec, durationSec);
    endRatio.value = ratio(selectionStartSec + windowSec, durationSec);
  }, [
    dragging,
    durationSec,
    endRatio,
    selectionStartSec,
    startRatio,
    windowSec,
  ]);

  const pan = Gesture.Pan()
    .enabled(selectionEnabled && !disabled && durationSec > windowSec + 0.05)
    .activeOffsetX([-12, 12])
    .onStart(() => {
      dragging.value = true;
      dragOrigin.value = startRatio.value * durationSec;
      if (isPlaying) {
        runOnJS(onTogglePlay)();
      }
    })
    .onUpdate((event) => {
      const deltaSec =
        (event.translationX / Math.max(1, trackWidth.value)) * durationSec;
      const nextStart = Math.min(
        Math.max(0, dragOrigin.value + deltaSec),
        Math.max(0, durationSec - windowSec)
      );
      startRatio.value = durationSec > 0 ? nextStart / durationSec : 0;
      endRatio.value =
        durationSec > 0 ? (nextStart + windowSec) / durationSec : 1;
    })
    .onFinalize(() => {
      dragging.value = false;
      runOnJS(onSelectionStartChange)(startRatio.value * durationSec);
    });

  const tap = Gesture.Tap()
    .enabled(isDark && !disabled)
    .onEnd((_event, success) => {
      if (success) runOnJS(onTogglePlay)();
    });
  const selectionFrameStyle = useAnimatedStyle(() => ({
    left: `${clamp01(startRatio.value) * 100}%`,
    width: `${
      Math.max(0, clamp01(endRatio.value) - clamp01(startRatio.value)) * 100
    }%`,
  }));

  const leftHandleStyle = useAnimatedStyle(() => ({
    left: clamp01(startRatio.value) * Math.max(0, trackWidth.value - 3),
  }));
  const rightHandleStyle = useAnimatedStyle(() => ({
    left: Math.max(3, clamp01(endRatio.value) * trackWidth.value),
  }));
  const playbackLineStyle = useAnimatedStyle(() => ({
    opacity: dragging.value ? 0 : 1,
    transform: [{ translateX: clamp01(playheadRatio.value) * trackWidth.value }],
  }));

  return (
    <View style={[styles.block, isDark && styles.darkBlock]}>
      <View>
        <GestureDetector gesture={isDark ? Gesture.Race(pan, tap) : pan}>
          <View
            collapsable={false}
            accessible={isDark}
            accessibilityRole={isDark ? "button" : undefined}
            accessibilityState={
              isDark ? { disabled, selected: isPlaying } : undefined
            }
            accessibilityLabel={
              isDark
                ? isPlaying
                  ? "Pause selected recording"
                  : "Play selected recording"
                : undefined
            }
            accessibilityHint={
              isDark
                ? "Tap to preview. Drag left or right to move the selected crop window."
                : undefined
            }
            onAccessibilityTap={
              isDark
                ? () => {
                    if (!disabled) onTogglePlay();
                  }
                : undefined
            }
            style={[
              styles.track,
              { backgroundColor: trackBg },
              isDark && styles.darkTrack,
            ]}
            onLayout={(event) => {
              trackWidth.value = event.nativeEvent.layout.width;
            }}
          >
            <LiveSpectrogramView
              columns={columns}
              height={renderedTrackHeight}
              playheadCenter={false}
            />
            {selectionEnabled && (
              <LiveSpectrogramCropOverlay
                startRatio={startRatio}
                endRatio={endRatio}
              />
            )}
            {isPlaying && (
              <Animated.View
                pointerEvents="none"
                style={[styles.playbackLine, playbackLineStyle]}
              />
            )}
            {/* Waveform bars
            <View style={styles.bars}>{renderBars(peaks, idleBar)}</View>
            <Animated.View style={[styles.clip, clipStyle]} pointerEvents="none">
              <Animated.View style={[styles.bars, shiftStyle]}>
                {renderBars(peaks, selectedBar)}
              </Animated.View>
            </Animated.View>
            */}
            {isDark && selectionEnabled && (
              <>
                <Animated.View
                  pointerEvents="none"
                  style={[styles.darkSelectionFrame, selectionFrameStyle]}
                />
                <Animated.View
                  pointerEvents="none"
                  style={[styles.darkGrip, leftHandleStyle]}
                >
                  <CropGripDark style={styles.darkGripGlyph} />
                </Animated.View>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.darkGrip,
                    rightHandleStyle,
                    styles.darkRightGrip,
                  ]}
                >
                  <CropGripDark style={styles.darkGripGlyph} />
                </Animated.View>
              </>
            )}
          </View>
        </GestureDetector>
        <View pointerEvents="box-none" style={styles.playOverlayTrack}>
          <Animated.View
            pointerEvents="box-none"
            style={[styles.playOverlayFrame, selectionFrameStyle]}
          >
            <SoundPlayButton
              isPlaying={isPlaying}
              onPress={onTogglePlay}
              size={32}
              accessibilityLabel={
                isPlaying ? "Pause selected audio" : copy.tapToPreview
              }
            />
          </Animated.View>
        </View>
      </View>

      <View style={styles.times}>
        <Text
          style={[
            styles.time,
            { color: isDark ? colors.primaryCTA : colors.textPrimary },
          ]}
        >
          {formatSoundMmSs(0)}
          {isDark ? "s" : ""}
        </Text>
        <Text
          style={[
            styles.time,
            { color: isDark ? colors.primaryCTA : colors.textPrimary },
          ]}
        >
          {formatSoundMmSs(durationSec)}
          {isDark ? "s" : ""}
        </Text>
      </View>

      {!isDark && (
        <TouchableOpacity
          onPress={onTogglePlay}
          disabled={disabled}
          activeOpacity={0.7}
          style={styles.hintRow}
        >
          <MaterialIcons
            name="play-circle-outline"
            size={16}
            color={colors.textTertiary}
          />
          <Text style={[styles.hint, { color: colors.textTertiary }]}>
            {copy.tapToPreview}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// function renderBars(peaks: number[], color: string) {
//   return peaks.map((peak, index) => (
//     <View key={index} style={styles.barSlot}>
//       <View
//         style={[
//           styles.bar,
//           {
//             height: `${Math.round(peak * 100)}%`,
//             backgroundColor: color,
//           },
//         ]}
//       />
//     </View>
//   ));
// }

function ratio(seconds: number, total: number): number {
  if (!(total > 0)) return 0;
  return Math.min(1, Math.max(0, seconds / total));
}

function clamp01(value: number): number {
  "worklet";
  return Math.min(1, Math.max(0, value));
}

const styles = StyleSheet.create({
  darkBlock: { gap: 4 },
  darkTrack: { height: 100, borderRadius: 8 },
  darkSelectionFrame: {
    zIndex: 2,
    position: "absolute",
    top: 0,
    bottom: 0,
    borderTopWidth: 3,
    borderBottomWidth: 3,
    borderColor: "#EF4444",
  },
  darkLeftHandle: {
    top: 0,
    bottom: 0,
    marginLeft: 0,
    backgroundColor: "#EF4444",
  },
  darkRightHandle: {
    top: 0,
    bottom: 0,
    marginLeft: -3,
    backgroundColor: "#EF4444",
  },
  darkGrip: {
    zIndex: 4,
    position: "absolute",
    top: 40,
    width: 9,
    height: 20,
    borderRadius: 2,
    backgroundColor: "#EF4444",
    alignItems: "center",
    justifyContent: "center",
  },
  darkRightGrip: { marginLeft: -9 },
  darkGripGlyph: { transform: [{ rotate: "90deg" }] },
  block: {
    width: "100%",
    gap: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  headerTitle: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    lineHeight: 24,
  },
  headerMeta: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  track: {
    width: "100%",
    height: TRACK_HEIGHT,
    borderRadius: 16,
    overflow: "hidden",
    justifyContent: "center",
  },
  bars: {
    flexDirection: "row",
    alignItems: "center",
    height: "100%",
    paddingHorizontal: 10,
    gap: 2,
  },
  barSlot: {
    flex: 1,
    height: "78%",
    justifyContent: "center",
  },
  bar: {
    width: "100%",
    borderRadius: 2,
    minHeight: 4,
  },
  clip: {
    position: "absolute",
    top: 0,
    bottom: 0,
    overflow: "hidden",
  },
  handle: {
    zIndex: 2,
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 3,
    borderRadius: 2,
    backgroundColor: HANDLE_COLOR,
  },
  playbackLine: {
    zIndex: 3,
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 2,
    marginLeft: -1,
    backgroundColor: "#EF4444",
  },
  leftHandle: { marginLeft: 0 },
  rightHandle: { marginLeft: -3 },
  playOverlayTrack: {
    ...StyleSheet.absoluteFillObject,
  },
  playOverlayFrame: {
    position: "absolute",
    top: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  times: {
    width: "100%",
    height: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  time: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    lineHeight: 16,
  },
  timeMark: {
    position: "absolute",
    width: 48,
    marginLeft: -24,
    textAlign: "center",
  },
  hintRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingTop: 2,
  },
  hint: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 18,
  },
});
