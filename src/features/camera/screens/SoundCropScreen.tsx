import { AppImage } from "../../../components/AppImage";
import { Images } from "../../../assets";
/**
 * Crop a live recording before sound identification.
 * Figma 8908:90380 / 8908:90466 — fixed 10/15/25s window, drag to move.
 */

import React, { useEffect } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { FindYourBirdBackground } from "../../bird-personality/components/FindYourBirdBackground";
import { CameraStackParamList } from "../../../navigation/types";
import { useTheme } from "../../../hooks/useTheme";
import {
  SoundRecordingCropContent,
  type SoundCropSession,
} from "../components/SoundRecordingCropContent";
import { useSoundRecordingSpectrogramStore } from "../soundRecordingSpectrogram.store";

type Nav = NativeStackNavigationProp<CameraStackParamList, "SoundCrop">;
type ScreenRoute = RouteProp<CameraStackParamList, "SoundCrop">;

export const SoundCropScreen: React.FC = () => {
  const theme = useTheme();
  const colors = theme.colors;
  const { width } = useWindowDimensions();
  const navigation = useNavigation<Nav>();
  const {
    audioUri,
    durationSec,
    recordedAt,
    spectrogramColumns,
    returnTo,
    fromLibrary,
    previewOnly,
  } = useRoute<ScreenRoute>().params;

  useEffect(() => {
    if (spectrogramColumns && spectrogramColumns.length > 0) {
      useSoundRecordingSpectrogramStore
        .getState()
        .setColumns(spectrogramColumns);
    }
  }, [spectrogramColumns]);

  const session: SoundCropSession = {
    audioUri,
    durationSec,
    recordedAt,
  };

  const handleBack = () => {
    if (fromLibrary && returnTo?.tab === "Home") {
      navigation.getParent()?.navigate("Home", { screen: "AudioGallery" });
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.getParent()?.navigate("Home", { screen: "HomeMain" });
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.surfacePrimary }]}>
      {theme.mode === "dark" ? (
        <AppImage
          source={Images.soundIdentifyEntryBackgroundDark}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width,
            height: (width * 587) / 375,
          }}
          resizeMode="contain"
          pointerEvents="none"
          preferRNImage
          fadeDuration={0}
        />
      ) : (
        <FindYourBirdBackground />
      )}
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <SoundRecordingCropContent
          session={session}
          previewOnly={previewOnly}
          navigation={navigation}
          onBack={handleBack}
          returnTo={returnTo}
        />
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
});
