/**
 * Selected-photo review before identification.
 * Ported Figma reference: Bird Identifier — "1 photo" (11698:77261) and "2 photos preview" (11739:19406).
 */
import React from "react";
import {
  BackHandler,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsDark, useTheme } from "../../../hooks/useTheme";
import { FONTS } from "../../../common/typography";
import type { CroppedImageObject } from "../cropImageAndReturnObject";
import Back from "../../../assets/capture-figma/back.svg";
import Remove from "../../../assets/capture-figma/remove.svg";
import RemoveDark from "../../../assets/capture-figma/remove-dark.svg";
import ReviewFrame from "../../../assets/capture-figma/review-frame.svg";
import ThumbRemove from "../../../assets/capture-figma/thumb-remove.svg";
import ThumbRemoveDark from "../../../assets/capture-figma/thumb-remove-dark.svg";

/** Single-image identify ("Image 1/1"). Multi-image flow kept in comments below. */
export const MAX_REVIEW_PHOTOS = 1;
// multi-image: export const MAX_REVIEW_PHOTOS = 2; // "Image 1/2"
const PREVIEW_MAX = 335;
const PREVIEW_RADIUS = 24;
/** Frame asset is 341pt for the 335pt window (3pt stroke overhang per side). */
const FRAME_ASSET = 341;
const FRAME_WINDOW = 335;
const STACKED_MAX = 200;
const GOLD = "#DCA50D";

type Props = {
  images: CroppedImageObject[];
  busy?: boolean;
  onBack: () => void;
  onRemove: (index: number) => void;
  /** Multi-image flow only — not rendered while identify is single-image. */
  onAddAnother?: () => void;
  /** Multi-image flow only — not rendered while identify is single-image. */
  onRetake?: () => void;
  onIdentify: () => void;
};

const photoUri = (image: CroppedImageObject) => image.previewUri ?? image.uri;

export function CapturePhotoReview({
  images,
  busy = false,
  onBack,
  onRemove,
  // multi-image: onAddAnother,
  // multi-image: onRetake,
  onIdentify,
}: Props) {
  const dark = useIsDark();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // Single-image: never show the stacked two-photo review.
  const twoUp = MAX_REVIEW_PHOTOS > 1 && images.length > 1;
  // multi-image: const twoUp = images.length > 1;
  const first = images[0];
  const ThumbRemoveIcon = dark ? ThumbRemoveDark : ThumbRemove;
  const RemoveIcon = dark ? RemoveDark : Remove;
  const badgeColor = dark ? "#1C1C1C" : "#F6F6F6";
  // Space left for photos after header (52), buttons (108) and their margins.
  const available = height - insets.top - insets.bottom - 52 - 108 - 72;

  useFocusEffect(
    React.useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (!busy) onBack();
        return true;
      });
      return () => sub.remove();
    }, [onBack, busy])
  );

  const header = (
    <View style={styles.header}>
      <Pressable
        disabled={busy}
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Back to camera"
        style={styles.back}
        hitSlop={8}
      >
        <Back />
      </Pressable>
    </View>
  );

  const removeButton = (i: number, style: object, Icon: typeof Remove) => (
    <Pressable
      disabled={busy}
      onPress={() => onRemove(i)}
      accessibilityRole="button"
      accessibilityLabel={`Remove photo ${i + 1}`}
      hitSlop={12}
      style={[style, { backgroundColor: badgeColor }]}
    >
      <Icon />
    </Pressable>
  );

  let body: React.ReactNode;
  if (twoUp) {
    // Figma 11740:61422 — two 200pt photos, 32pt apart, gold outline, × badge.
    const size = Math.max(
      120,
      Math.min(STACKED_MAX, width - 80, (available - 32) / 2)
    );
    body = (
      <ScrollView
        contentContainerStyle={styles.stack}
        showsVerticalScrollIndicator={false}
      >
        {images.slice(0, MAX_REVIEW_PHOTOS).map((image, i) => (
          <View key={`${image.uri}-${i}`} style={{ width: size, height: size }}>
            <Image
              source={{ uri: photoUri(image) }}
              resizeMode="cover"
              accessibilityLabel={`Selected bird photo ${i + 1}`}
              style={styles.stackPhoto}
            />
            {removeButton(i, styles.stackRemove, RemoveIcon)}
          </View>
        ))}
      </ScrollView>
    );
  } else {
    // Figma 11698:77279 — 335pt framed photo, thumbnail row and counter.
    const preview = Math.max(
      160,
      Math.min(PREVIEW_MAX, width - 40, available - 100)
    );
    const k = preview / FRAME_WINDOW;
    body = (
      <View style={styles.single}>
        <View style={{ width: preview, height: preview }}>
          {first ? (
            <Image
              source={{ uri: photoUri(first) }}
              resizeMode="cover"
              accessibilityLabel="Selected bird photo 1"
              style={[styles.fill, { borderRadius: PREVIEW_RADIUS * k }]}
            />
          ) : null}
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: ((FRAME_WINDOW - FRAME_ASSET) / 2) * k,
              top: ((FRAME_WINDOW - FRAME_ASSET) / 2) * k,
            }}
          >
            <ReviewFrame width={FRAME_ASSET * k} height={FRAME_ASSET * k} />
          </View>
        </View>
        <View style={styles.thumbSection}>
          <View style={styles.thumbs}>
            {first ? (
              <View style={styles.thumb}>
                <Image
                  source={{ uri: photoUri(first) }}
                  resizeMode="cover"
                  style={[styles.fill, styles.thumbImage]}
                />
                {removeButton(0, styles.thumbRemove, ThumbRemoveIcon)}
              </View>
            ) : null}
            {/* multi-image: empty second slot that triggers Add Another Photo
            <Pressable
              disabled={busy}
              onPress={onAddAnother}
              accessibilityRole="button"
              accessibilityLabel="Add another photo"
              style={styles.emptySlot}
            />
            */}
          </View>
          <Text style={styles.counter}>
            {`Image ${images.length}/${MAX_REVIEW_PHOTOS}`}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {!twoUp && first ? (
        <>
          {/* Figma 11698:77262 — the photo fills the screen under an 80% scrim. */}
          <Image
            source={{ uri: photoUri(first) }}
            resizeMode="cover"
            blurRadius={2}
            style={StyleSheet.absoluteFill}
            accessible={false}
          />
          <View style={[StyleSheet.absoluteFill, styles.scrim]} />
        </>
      ) : null}
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top,
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
      >
        {header}
        <View style={styles.body}>{body}</View>
        <View style={styles.actions}>
          {/* multi-image: Add Another Photo (1 photo) / Retake photos (2 photos)
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={twoUp ? "Retake photos" : "Add Another Photo"}
            disabled={busy}
            onPress={twoUp ? (onRetake ?? onBack) : onAddAnother}
            style={[
              styles.action,
              {
                backgroundColor: "#FFFFFF",
                borderColor: dark ? "#333333" : "#E7E7E7",
                borderWidth: 1,
              },
            ]}
          >
            <Text style={[styles.label, { color: "#111111" }]}>
              {twoUp ? "Retake photos" : "Add Another Photo"}
            </Text>
          </Pressable>
          */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Identify Bird"
            disabled={busy}
            accessibilityState={{ disabled: busy, busy }}
            onPress={onIdentify}
            style={[styles.action, { backgroundColor: colors.primaryCTA }]}
          >
            <Text style={[styles.label, { color: "#FFFFFF" }]}>
              Identify Bird
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#111111" },
  scrim: { backgroundColor: "rgba(0,0,0,0.8)" },
  content: { flex: 1 },
  header: { height: 52, paddingHorizontal: 20, justifyContent: "center" },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  body: { flex: 1 },
  fill: { width: "100%", height: "100%" },
  // One photo
  single: { flex: 1, alignItems: "center", justifyContent: "center", gap: 24 },
  thumbSection: { alignItems: "center", gap: 8 },
  thumbs: { flexDirection: "row", alignItems: "center", gap: 16 },
  thumb: { width: 40, height: 40 },
  thumbImage: { borderRadius: 8, backgroundColor: "rgba(246,246,246,0.5)" },
  // Figma "Button-Icon": 16pt circle at left 30 / top -5 of the thumbnail.
  thumbRemove: {
    position: "absolute",
    left: 30,
    top: -5,
    width: 16,
    height: 16,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  emptySlot: {
    width: 48,
    height: 48,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: GOLD,
    backgroundColor: "rgba(246,246,246,0.2)",
  },
  counter: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: "#949494",
  },
  // Two photos
  stack: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 32,
    gap: 32,
  },
  stackPhoto: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: GOLD,
  },
  // Figma 11740:61425: 20pt circle overlapping the top-right corner.
  stackRemove: {
    position: "absolute",
    right: -7,
    top: -12,
    width: 20,
    height: 20,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  // Figma: buttons 19pt from the edges, 12pt apart, 40pt above the bottom.
  actions: { paddingHorizontal: 19, paddingTop: 24, paddingBottom: 8, gap: 12 },
  action: {
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  label: { fontFamily: FONTS.medium, fontSize: 16, lineHeight: 24 },
});
