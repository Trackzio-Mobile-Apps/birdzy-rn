import React from "react";
import { StyleSheet, View } from "react-native";
import FastImage from "react-native-fast-image";
import { EXPLORE_COLORS } from "../content/explore.colors";
import { useTheme } from "../../../hooks/useTheme";

/** Pin geometry from the Explore design: 28px disc, 2px padding, photo inside, tail below. */
const DISC = 28;
const PADDING = 2;
const TAIL = 10;

type Props = {
  /** Present once the list has a photo URL for this species; chrome still shows without it. */
  imageUrl?: string;
  /** Figma 8717:61771 — purple chrome when this pin is the focused bird. */
  selected?: boolean;
};

/** A single bird's photo in a map pin, anchored at the tail tip. */
export const ExploreMapPin: React.FC<Props> = ({ imageUrl, selected }) => {
  const theme = useTheme();
  const fill = selected
    ? EXPLORE_COLORS.selectedStroke
    : theme.colors.surfacePrimary;
  return (
    <View accessibilityLabel="Bird" style={styles.container}>
      <View style={[styles.tail, { backgroundColor: fill }]} />
      <View style={[styles.disc, { backgroundColor: fill }]}>
        {imageUrl ? (
          <FastImage
            source={{
              uri: imageUrl,
              cache: FastImage.cacheControl.immutable,
              priority: FastImage.priority.high,
            }}
            resizeMode={FastImage.resizeMode.cover}
            style={styles.photo}
          />
        ) : (
          <View style={styles.photo} />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { width: DISC, height: DISC + TAIL / 2 },
  disc: {
    width: DISC,
    height: DISC,
    borderRadius: DISC / 2,
    padding: PADDING,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  photo: {
    width: DISC - PADDING * 2,
    height: DISC - PADDING * 2,
    borderRadius: (DISC - PADDING * 2) / 2,
    backgroundColor: "rgba(0,0,0,0.06)",
  },
  tail: {
    position: "absolute",
    bottom: 0,
    alignSelf: "center",
    width: TAIL,
    height: TAIL,
    transform: [{ rotate: "45deg" }],
    borderRadius: 2,
  },
});
