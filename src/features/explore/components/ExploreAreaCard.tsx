import { AppImage } from "@/components/AppImage";
import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { Text } from "../../../atoms";
import { Images } from "../../../assets";
import { FONTS } from "../../../common/typography";
import { useTheme } from "../../../hooks/useTheme";
import type { ExploreArchetypeCard } from "../services/explore.api.types";
import { ExploreFastPhoto } from "./ExploreFastPhoto";
import { useExploreWishlist } from "../useExploreWishlist";
import { EXPLORE_COPY } from "../content/explore.strings";

/** Figma 8717:61771 floating selection card width. */
export const EXPLORE_AREA_CARD_WIDTH = 280;
const IMAGE_SIZE = 100;
const SPOTTED_TAG_BG = "#EDE4EF";
const SPOTTED_TAG_TEXT = "#785284";

type Props = {
  item: ExploreArchetypeCard;
  onPress: (archetypeId: string) => void;
  /** Clears the map selection (single-bird Figma card). */
  onClose?: () => void;
};

/**
 * Expanded-map bird card (Figma 8717:61771): photo, Spotted now tag, names,
 * wishlist star. Optional close dismisses the selection.
 */
export const ExploreAreaCard = React.memo(function ExploreAreaCard({
  item,
  onPress,
  onClose,
}: Props) {
  const theme = useTheme();
  const { starred, pending, pendingRef, toggle } = useExploreWishlist(item);
  const commonName = item.commonName?.trim();

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={commonName || item.scientificName}
      activeOpacity={0.85}
      onPress={() => {
        if (!pendingRef.current) onPress(item.archetypeId);
      }}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surfacePrimary,
          borderColor: theme.colors.border0,
        },
      ]}
    >
      <View style={styles.imageWrap}>
        <ExploreFastPhoto
          uri={item.defaultImageUrl || item.imageUrls?.[0]}
          width={IMAGE_SIZE}
          height={IMAGE_SIZE}
          style={styles.image}
        />
        {onClose ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={EXPLORE_COPY.clearSelection}
            hitSlop={8}
            activeOpacity={0.7}
            onPress={onClose}
            style={styles.close}
          >
            <MaterialIcons
              name="close"
              size={12}
              color={theme.colors.textPrimary}
            />
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={styles.details}>
        {item.isSpottedNow ? (
          <View style={styles.tag}>
            <Text style={styles.tagText}>{EXPLORE_COPY.spottedNow}</Text>
          </View>
        ) : (
          <View />
        )}
        <View style={styles.names}>
          <Text
            style={[styles.commonName, { color: theme.colors.textPrimary }]}
            numberOfLines={2}
          >
            {commonName || item.scientificName}
          </Text>
          {!!commonName ? (
            <Text
              style={[
                styles.scientificName,
                { color: theme.colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {item.scientificName}
            </Text>
          ) : null}
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={
            starred ? "Remove from wishlist" : EXPLORE_COPY.wishlist
          }
          accessibilityState={{ disabled: pending, busy: pending }}
          disabled={pending}
          hitSlop={8}
          activeOpacity={0.7}
          onPress={() => {
            void toggle();
          }}
          style={[
            styles.star,
            { backgroundColor: theme.colors.surfacePrimary },
          ]}
        >
          <AppImage
            source={
              starred ? Images.wishlistStarFilled : Images.wishlistStar
            }
            resizeMode="contain"
            style={styles.starIcon}
          />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  card: {
    width: EXPLORE_AREA_CARD_WIDTH,
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  imageWrap: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
  },
  image: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.06)",
  },
  close: {
    position: "absolute",
    top: 5,
    left: 5,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  details: {
    flex: 1,
    minWidth: 0,
    justifyContent: "space-between",
    padding: 12,
    paddingRight: 40,
  },
  names: { gap: 2 },
  commonName: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    lineHeight: 20,
  },
  scientificName: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  tag: {
    alignSelf: "flex-start",
    backgroundColor: SPOTTED_TAG_BG,
    borderRadius: 100,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  tagText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 16,
    color: SPOTTED_TAG_TEXT,
    textAlign: "center",
  },
  star: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  starIcon: { width: 16, height: 16 },
});
