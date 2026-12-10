import { SynchronizedMatchAutoplay } from "../../../components/SynchronizedMatchAutoplay";
import { CloseIcon } from "@/components/shared/CloseIcon";
import { NoMatchFeedback } from "../../../components/NoMatchFeedback";
import { topMatchImageUrls } from "../../../utils/topMatchImageUrls";
/**
 * Possible Matches Screen (post-identification)
 * Figma: Bird Identifier — Possible matches (8672:87227), location banner (8728:31542)
 */

import { TopFiveMatchCard } from "../components/TopFiveMatchCard";
import { useIdentificationDiagnosticsStore } from "../identificationDiagnostics.store";
import BackLight from "../../../assets/identification/figma/back-light.svg";
import BackDark from "../../../assets/identification/figma/back-dark.svg";
import { AppImage } from "@/components/AppImage";
import React, {
  useCallback,
  useRef,
  useEffect,
  useState,
  useMemo,
} from "react";
import { useFocusEffect } from "@react-navigation/native";
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  Pressable,
  Alert,
} from "react-native";
import { CachedRemoteImage } from "@/components/AppImage";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, useIsDark } from "../../../hooks/useTheme";
import { useBackHandler } from "../../../utils/backHandler";
import { useToast } from "../../../hooks/useToast";
import { useStrings } from "../../../hooks/useStrings";
import { Text, NavBackIcon } from "../../../atoms";
import { CameraStackParamList } from "../../../navigation/types";
import {
  Images,
  DetailsMoreShareLight,
  DetailsMoreShareDark,
  DetailsMoreReportLight,
  DetailsMoreReportDark,
} from "../../../assets";
import {
  getDisplayName,
  getMushroomDisplayScientificFromFields,
} from "../../../utils/mushroomDisplayUtils";
import { analyticsService } from "../../../services/analytics/analytics.service";
import { EVENTS } from "../../../services/analytics/analytics.events";
import {
  getPossibleMatchThumbnailUri,
  POSSIBLE_MATCH_THUMBNAIL_HEIGHT,
  POSSIBLE_MATCH_THUMBNAIL_WIDTH,
} from "../../../utils/mushroomApiMappers";
import { prefetchRemoteImages } from "../../../utils/prefetchImages";
import { FONTS } from "../../../common/typography";
import { APP_COLORS } from "../../../config/colors";
import { Radius } from "../../../design";
import { useIdentificationResultsStore } from "../identificationResults.store";
import { IdentificationLocationBanner } from "../components/IdentificationLocationBanner";
import { SoundSampleCard } from "../components/SoundSampleCard";
import {
  SoundMatchesFooter,
  SoundCantFindSection,
} from "../components/SoundMatchesFooter";
import { SoundPlayButton } from "../components/SoundPlayButton";
import { SoundRecordingNoteCard } from "../components/SoundRecordingNoteCard";
import { useLocationToggleFlow } from "../useLocationToggleFlow";
import { shouldShowLocationBannerAsGranted } from "../locationToggle.helpers";
import { useBirdsStore } from "../../../features/catalogue/birds.store";
import { RemoveFromWishlistConfirmation } from "../../../components/RemoveFromWishlistConfirmation";
import {
  WizardAnswersFooter,
  WizardCantFindSection,
  WizardSectionDivider,
} from "../../discovery/components/WizardAnswersFooter";
import { useStepByStepStore } from "../../discovery/stepByStep.store";
import { buildWizardAnswerRows } from "../../discovery/utils/stepByStepAnswers";
import type { WizardQuestion } from "../../discovery/stepByStep.types";
import { ReportModal } from "../../../molecules/ReportModal";
import { AddSoundNotePopup } from "../../../molecules/Modal";
import { sendRatingFeedback } from "../../../services/rating/ratingFeedback.service";
import { HOME_STRINGS } from "../../../config/strings/home.strings";
import { CAMERA_STRINGS } from "../../../config/strings/camera.strings";
import { useIdentificationEntryStore } from "../identificationEntry.store";
import { FindYourBirdBackground } from "../../bird-personality/components/FindYourBirdBackground";
import { useCatalogueCardSound } from "../../catalogue/hooks/useCatalogueCardSound";
import { formatSoundStamp } from "../utils/soundCrop";
import { canAddAudioGalleryClip } from "../../../services/session/audioGalleryLimit.service";
import { navigateToSubscriptionMain } from "../../../utils/navigation";
import { HIT_SLOP } from "../../../constants/uiConstants";
import { mushroomSpecimenService } from "../../../services/specimen/mushroomSpecimen.service";
import { saveUnknownSoundRecording } from "../utils/saveSoundRecording";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { shareBird } from "../../../utils/shareUtils";

const CARD_IMAGE_WIDTH = POSSIBLE_MATCH_THUMBNAIL_WIDTH;
const CARD_IMAGE_HEIGHT = POSSIBLE_MATCH_THUMBNAIL_HEIGHT;
const LIST_HORIZONTAL_PADDING = 20;

function getMatchArchetypeId(item: any): string | null {
  const id =
    item?.archetypeId ??
    item?.id ??
    item?._id ??
    item?.match?._id ??
    item?.match?.archetypeId ??
    item?.match?.custom_id;
  if (id == null || String(id).length === 0) return null;
  return String(id);
}

type OtherPossibleMatchesScreenRouteProp = RouteProp<
  CameraStackParamList,
  "OtherPossibleMatches"
>;
type OtherPossibleMatchesScreenNavigationProp = NativeStackNavigationProp<
  CameraStackParamList,
  "OtherPossibleMatches"
>;

const getMatchDisplayName = (item: any): string => {
  const nested = item?.match ?? {};
  return (
    getDisplayName({
      commonNames: item?.commonNames ?? nested.commonNames,
      genusCommonNames: item?.genusCommonNames ?? nested.genusCommonNames,
      commonName: item?.commonName ?? nested.commonName,
      name: item?.name ?? nested.name,
      scientificName:
        item?.scientificName ??
        nested.scientificName ??
        nested.verbatimScientificName,
      canonicalName: item?.canonicalName ?? nested.canonicalName,
      verbatimScientificName: nested.verbatimScientificName,
    }) || "Unknown"
  );
};

/** Identify sends similarityScore as 0–1. Mapped matches already store 0–100. */
function matchAccuracyPercent(item: {
  accuracy?: number;
  similarityScore?: number;
}): number | undefined {
  const raw =
    typeof item.accuracy === "number"
      ? item.accuracy
      : typeof item.similarityScore === "number"
      ? item.similarityScore
      : undefined;
  if (raw == null || !Number.isFinite(raw)) return undefined;
  return Math.round(raw <= 1 ? raw * 100 : raw);
}

export const OtherPossibleMatchesScreen: React.FC = () => {
  const theme = useTheme();
  const colors = theme.colors;
  const isDark = useIsDark();
  const { showToast } = useToast();
  const strings = useStrings();
  const favorites = useBirdsStore((s) => s.favorites);
  const toggleFavorite = useBirdsStore((s) => s.toggleFavorite);
  const navigation = useNavigation<OtherPossibleMatchesScreenNavigationProp>();
  const route = useRoute<OtherPossibleMatchesScreenRouteProp>();
  const routeMatches = route.params?.matches ?? [];
  const storedMatches = useIdentificationResultsStore((s) => s.matches);
  const storedIdentificationImage = useIdentificationResultsStore(
    (s) => s.identificationImage
  );
  const uploadedSoundUrls = useIdentificationResultsStore(
    (s) => s.uploadedSoundUrls
  );
  const uploadedImageUrls = useIdentificationResultsStore(
    (s) => s.uploadedImageUrls
  );
  // Prefer in-memory store (set on analyze screen) for instant paint after navigation.
  const matches = routeMatches.length > 0 ? routeMatches : storedMatches;
  const fromStepByStep = route.params?.fromStepByStep === true;
  const fromSound = route.params?.fromSound === true;
  const audioUri = route.params?.audioUri;
  const audioDurationSec = route.params?.audioDurationSec ?? 0;
  const recordedAt = route.params?.recordedAt ?? Date.now();
  const soundCopy = CAMERA_STRINGS.sound;
  const wizardAnswers = useStepByStepStore((s) => s.answers);
  const wizardAnswerRows = fromStepByStep
    ? buildWizardAnswerRows(wizardAnswers)
    : [];
  const wizardCopy = HOME_STRINGS.discovery.stepByStep;
  const [showReportModal, setShowReportModal] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showAddNote, setShowAddNote] = useState(false);
  const [recordingNote, setRecordingNote] = useState("");
  const [savedToUnknown, setSavedToUnknown] = useState(false);
  const [savedRecordingId, setSavedRecordingId] = useState<string | null>(null);
  const safeInsets = useSafeAreaInsets();
  // Figma: toast bottom 44 = 32 home-indicator bar + 12 gap. Use the real bottom inset
  // so it clears the home indicator / Android nav bar on every device.
  const savedToastBottom = Math.max(safeInsets.bottom, 32) + 12;
  const [savingRecording, setSavingRecording] = useState(false);
  const { playingId, toggleSound } = useCatalogueCardSound();
  const screenTitle =
    route.params?.title ?? strings.camera.results.possibleMatchesHeading;
  const returnTo = route.params?.returnTo;
  const useNewMatchCards = returnTo?.tab !== "Catalogue";
  const isPhotoTopFive =
    !fromSound && !fromStepByStep && returnTo?.tab !== "Catalogue";
  const Back = isDark ? BackDark : BackLight;
  const identificationImage =
    route.params?.identificationImage ?? storedIdentificationImage;
  const {
    location,
    locationLabel,
    permissionGranted: locationPermissionGranted,
    openCustomLocationSheet,
    syncPermission,
  } = useLocationToggleFlow();
  const showLocationBanner = returnTo?.tab !== "Catalogue" && !fromSound;
  const showLocationAsGranted = shouldShowLocationBannerAsGranted(
    locationPermissionGranted,
    location
  );
  const pinCantFindFooter =
    matches.length <= 2 && (fromStepByStep || fromSound);

  const handleLocationToggle = useCallback(
    (enabled: boolean) => {
      if (!enabled) return;
      openCustomLocationSheet();
    },
    [openCustomLocationSheet]
  );

  const handlePressSetLocation = useCallback(() => {
    openCustomLocationSheet();
  }, [openCustomLocationSheet]);
  const [stepVisibleCount, setStepVisibleCount] = useState(
    STEP_BY_STEP_PAGE
  );
  const stepMatches = useMemo(
    () => (fromStepByStep ? matches.slice(0, STEP_BY_STEP_MAX) : matches),
    [fromStepByStep, matches]
  );
  useEffect(() => {
    setStepVisibleCount(STEP_BY_STEP_PAGE);
  }, [matches]);
  const listMatches = useMemo(() => {
    if (isPhotoTopFive) return matches.slice(0, 5);
    if (fromStepByStep) return stepMatches.slice(0, stepVisibleCount);
    return matches;
  }, [
    fromStepByStep,
    isPhotoTopFive,
    matches,
    stepMatches,
    stepVisibleCount,
  ]);
  const matchesRef = useRef(matches);
  const [imageErrorKeys, setImageErrorKeys] = useState<Set<string>>(new Set());
  const [showRemoveWishlistConfirm, setShowRemoveWishlistConfirm] =
    useState(false);
  const [pendingWishlistRemove, setPendingWishlistRemove] = useState<{
    archetypeId: string;
    name: string;
  } | null>(null);
  const [autoplayPaused, setAutoplayPaused] = useState(false);
  const wishlistToggleInFlight = useRef<Set<string>>(new Set());

  useEffect(() => {
    matchesRef.current = matches;
  }, [matches]);

  useEffect(() => {
    prefetchRemoteImages(
      matches.map((item) => getPossibleMatchThumbnailUri(item)),
      5
    );
  }, [matches]);

  useFocusEffect(
    useCallback(() => {
      void syncPermission();
    }, [syncPermission])
  );

  const optionsEnterTimeRef = useRef(0);
  useFocusEffect(
    useCallback(() => {
      optionsEnterTimeRef.current = Date.now();
      analyticsService.logEvent(EVENTS.identification_all_options_screen, {
        match_count: String(matches.length),
      });
      return () => {
        const durationSeconds = Math.round(
          (Date.now() - optionsEnterTimeRef.current) / 1000
        );
        if (durationSeconds > 0) {
          analyticsService.logEvent(EVENTS.identification_all_options_screen, {
            time_spent: String(durationSeconds),
          });
        }
      };
    }, [matches.length])
  );

  const recordDiagnostics = useIdentificationDiagnosticsStore(
    (state) => state.record
  );
  useEffect(() => {
    if (isPhotoTopFive)
      recordDiagnostics(matches.map(getMatchDisplayName), {
        totalCount: matches.length,
      });
  }, [isPhotoTopFive, matches, recordDiagnostics]);

  const handleBack = useCallback(() => {
    if (returnTo) {
      (navigation.getParent() as any)?.navigate(returnTo.tab, {
        screen: returnTo.screen,
        params: returnTo.params,
      });
      return;
    }
    if (fromStepByStep) {
      useIdentificationEntryStore
        .getState()
        .setSuppressFtueAutoNavigation(true);
      navigation.getParent()?.navigate("Home", { screen: "StepByStep" });
      return;
    }
    const state = navigation.getState();
    if (state.index > 0) {
      navigation.goBack();
      return;
    }
    navigation.getParent()?.navigate("Home", { screen: "HomeMain" });
  }, [navigation, returnTo, fromStepByStep]);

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

  const navigateToMatchDetails = useCallback(
    (item: any, _index: number) => {
      const id = getMatchArchetypeId(item);
      if (!id) {
        showToast(
          "Bird details are unavailable. Please try another match.",
          "warning"
        );
        return;
      }
      const acc =
        item.accuracy ??
        (item.similarityScore != null
          ? Math.round(
              item.similarityScore <= 1
                ? item.similarityScore * 100
                : item.similarityScore
            )
          : undefined);
      // Prefer the flattened card payload; nested `.match` duplicates the same
      // species blob and inflates navigation state on open.

      if (returnTo?.tab === "Catalogue") {
        navigation.getParent()?.navigate("MainTabs", {
          screen: "Catalogue",
          params: {
            screen: "BirdDetails",
            params: {
              birdId: String(id),
              mushroomId: String(id),
              source: "catalogue",
              // Legacy cross-tab recovery only; CameraStack opens use goBack.
              otherMatches: matchesRef.current,
              fromOtherPossibleMatches: true,
              otherPossibleMatchesTitle: screenTitle,
              otherPossibleMatchesReturnTo: returnTo,
            },
          },
        });
        return;
      }

      // Keep CameraStack params light: results already live in
      // useIdentificationResultsStore, and Back pops to the same Top 5
      // instance. Passing the full match list + nested blobs here has caused
      // process kills when opening details over a large capture.
      navigation.navigate("BirdDetails", {
        birdId: String(id),
        mushroomId: String(id),
        source: "identification",
        fromOtherPossibleMatches: true,
        otherPossibleMatchesTitle: screenTitle,
        identificationAccuracy: acc,
        identificationImage,
        identificationRecording: fromSound
          ? {
              urls: uploadedSoundUrls?.length
                ? uploadedSoundUrls
                : audioUri
                ? [audioUri]
                : [],
              recordedAt,
            }
          : undefined,
      });
    },
    [
      navigation,
      returnTo,
      screenTitle,
      identificationImage,
      fromSound,
      uploadedSoundUrls,
      audioUri,
      recordedAt,
      showToast,
    ]
  );

  const handleMatchPress = useCallback(
    (item: any, index: number) => {
      analyticsService.logEvent(EVENTS.identification_option_chosen, {
        option_number: String(index + 1),
        mushroom_name: getMatchDisplayName(item),
      });
      navigateToMatchDetails(item, index);
    },
    [navigateToMatchDetails]
  );

  const handleEditAnswer = useCallback(
    (question: WizardQuestion) => {
      useStepByStepStore.getState().setEditQuestion(question);
      navigation.getParent()?.navigate("Home", {
        screen: "StepByStep",
        params: { editQuestion: question },
      });
    },
    [navigation]
  );

  const handleShareTopMatch = useCallback(async () => {
    setShowMenu(false);
    const top = matches[0];
    if (!top) {
      showToast("No matches to share yet.", "warning");
      return;
    }
    const displayName = getMatchDisplayName(top);
    const nested = top?.match ?? {};
    const imageUri = getPossibleMatchThumbnailUri(top);
    try {
      await shareBird(
        displayName,
        nested.scientificName ?? top.scientificName,
        imageUri
      );
    } catch {
      showToast("Failed to open share", "error");
    }
  }, [matches, showToast]);

  const soundStamp = formatSoundStamp(new Date(recordedAt));
  const soundPlace =
    showLocationAsGranted && locationLabel?.trim()
      ? locationLabel.trim()
      : soundCopy.noLocation;

  const handleSaveRecording = useCallback(async () => {
    if (savingRecording) return;
    const allowed = await canAddAudioGalleryClip();
    if (!allowed) {
      navigateToSubscriptionMain();
      return;
    }
    const uploaded =
      uploadedSoundUrls?.find(
        (uri) => typeof uri === "string" && /^https?:\/\//i.test(uri.trim())
      ) ?? "";
    if (!uploaded) {
      showToast(
        "The recording could not be saved. Please identify again.",
        "error"
      );
      return;
    }
    const imageUrlsFromMatches = matches
      .map((item) => getPossibleMatchThumbnailUri(item))
      .filter((uri): uri is string => !!uri && /^https?:\/\//i.test(uri));
    const imageUrls = [
      ...(uploadedImageUrls ?? []).filter((uri) =>
        /^https?:\/\//i.test(uri.trim())
      ),
      ...imageUrlsFromMatches,
    ];
    const uniqueImageUrls = [...new Set(imageUrls)];
    if (!uniqueImageUrls.length) {
      showToast(
        "Could not find a reference image for this recording. Try identifying again or pick a match first.",
        "error"
      );
      return;
    }
    setShowAddNote(true);
  }, [
    savingRecording,
    uploadedSoundUrls,
    uploadedImageUrls,
    matches,
    showToast,
  ]);

  const handleNoteContinue = useCallback(
    async (note: string) => {
      if (savingRecording) return;
      const uploaded =
        uploadedSoundUrls?.find(
          (uri) => typeof uri === "string" && /^https?:\/\//i.test(uri.trim())
        ) ?? "";
      const imageUrlsFromMatches = matches
        .map((item) => getPossibleMatchThumbnailUri(item))
        .filter((uri): uri is string => !!uri && /^https?:\/\//i.test(uri));
      const imageUrls = [
        ...(uploadedImageUrls ?? []).filter((uri) =>
          /^https?:\/\//i.test(uri.trim())
        ),
        ...imageUrlsFromMatches,
      ];
      const uniqueImageUrls = [...new Set(imageUrls)];
      try {
        setSavingRecording(true);
        const savedId = await saveUnknownSoundRecording({
          uploadedSoundUrl: uploaded,
          note,
          imageUrls: uniqueImageUrls,
        });
        setSavedRecordingId(savedId);
        setRecordingNote(note);
        setShowAddNote(false);
        setSavedToUnknown(true);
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
    [savingRecording, uploadedSoundUrls, uploadedImageUrls, matches, showToast]
  );

  const getMatchImageUri = (item: any): string | undefined =>
    getPossibleMatchThumbnailUri(item);

  const handleWishlistPress = useCallback(
    async (item: any) => {
      const archetypeId = getMatchArchetypeId(item);
      if (!archetypeId) {
        showToast(strings.collection.favorite.addFailed, "error");
        return;
      }
      if (wishlistToggleInFlight.current.has(archetypeId)) return;

      const wasFavorite = favorites.includes(archetypeId);
      if (wasFavorite) {
        setPendingWishlistRemove({
          archetypeId,
          name: getMatchDisplayName(item),
        });
        setShowRemoveWishlistConfirm(true);
        return;
      }

      wishlistToggleInFlight.current.add(archetypeId);
      try {
        const result = await toggleFavorite(archetypeId);
        if (result === "added") {
          showToast(strings.collection.favorite.added, "success");
        } else {
          showToast(
            useBirdsStore.getState().lastFavoriteError ??
              strings.collection.favorite.addFailed,
            "error"
          );
        }
      } finally {
        wishlistToggleInFlight.current.delete(archetypeId);
      }
    },
    [favorites, showToast, strings.collection.favorite, toggleFavorite]
  );

  const handleConfirmWishlistRemove = useCallback(async () => {
    const pending = pendingWishlistRemove;
    if (!pending) return;
    if (wishlistToggleInFlight.current.has(pending.archetypeId)) return;

    wishlistToggleInFlight.current.add(pending.archetypeId);
    try {
      const result = await toggleFavorite(pending.archetypeId);
      if (result === "removed") {
        showToast(strings.collection.favorite.removed, "success");
      } else {
        showToast(
          useBirdsStore.getState().lastFavoriteError ??
            strings.collection.favorite.removeFailed,
          "error"
        );
      }
    } finally {
      wishlistToggleInFlight.current.delete(pending.archetypeId);
      setPendingWishlistRemove(null);
      setShowRemoveWishlistConfirm(false);
    }
  }, [
    pendingWishlistRemove,
    showToast,
    strings.collection.favorite,
    toggleFavorite,
  ]);

  const renderSoundMatchItem = ({
    item,
    index,
  }: {
    item: any;
    index: number;
  }) => {
    const displayName = getMatchDisplayName(item);
    const nested = item?.match ?? {};
    const scientific = getMushroomDisplayScientificFromFields({
      commonNames: item?.commonNames ?? nested.commonNames,
      genusCommonNames: item?.genusCommonNames ?? nested.genusCommonNames,
      commonName: item?.commonName ?? nested.commonName,
      name: item?.name ?? nested.name,
      scientificName:
        item?.scientificName ??
        nested.scientificName ??
        nested.verbatimScientificName,
      verbatimScientificName: nested.verbatimScientificName,
    });
    const imageUri = getMatchImageUri(item);
    const itemKey = String(item.id ?? item._id ?? `match-${index}`);
    const thumbnailError = imageErrorKeys.has(itemKey);
    const cardBg = isDark ? colors.surfacePrimary : APP_COLORS.surfaceWhite;
    const cardBorder = isDark ? colors.border0 : APP_COLORS.borderLight;
    const soundUrls: string[] | undefined =
      item?.match?.soundUrls ?? item?.soundUrls;
    const isPlaying = playingId === itemKey;

    if (useNewMatchCards) {
      const archetypeId = getMatchArchetypeId(item);
      const cardSoundUrls = [
        ...(Array.isArray(item?.soundUrls) ? item.soundUrls : []),
        ...(Array.isArray(item?.match?.soundUrls) ? item.match.soundUrls : []),
      ].filter((u): u is string => typeof u === "string" && u.trim().length > 0);
      return (
        <TopFiveMatchCard
          soundControl={
            cardSoundUrls.length > 0 ? (
              <SoundPlayButton
                volumeToggle
                size={32}
                isPlaying={playingId === String(itemKey)}
                accessibilityLabel={`${
                  playingId === String(itemKey) ? "Mute" : "Play"
                } ${displayName} sound`}
                onPress={() => {
                  void toggleSound(String(itemKey), cardSoundUrls);
                }}
              />
            ) : undefined
          }
          autoplayPaused={autoplayPaused}
          name={displayName}
          scientificName={scientific}
          imageUrls={topMatchImageUrls(item)}
          wishlisted={archetypeId != null && favorites.includes(archetypeId)}
          onPress={() => handleMatchPress(item, index)}
          onWishlistPress={() => {
            void handleWishlistPress(item);
          }}
          accessory={
            <View style={styles.soundCardAccessory}>
              <Text
                style={[
                  styles.soundCardMetadata,
                  { color: colors.textSecondary },
                ]}
              >
                {soundStamp} • {soundPlace}
              </Text>
            </View>
          }
        />
      );
    }

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => handleMatchPress(item, index ?? 0)}
        style={styles.matchCardWrap}
      >
        <View
          style={[
            styles.soundMatchCard,
            { borderColor: cardBorder, backgroundColor: cardBg },
          ]}
        >
          <View
            style={[
              styles.soundThumbWrap,
              { backgroundColor: colors.surfaceVariant },
            ]}
          >
            {imageUri && !thumbnailError ? (
              <CachedRemoteImage
                uri={imageUri}
                style={styles.soundThumb}
                resizeMode="cover"
                priority="high"
                onError={() =>
                  setImageErrorKeys((prev) => new Set(prev).add(itemKey))
                }
              />
            ) : (
              <AppImage
                source={Images.card_image_placeholder}
                style={styles.soundThumb}
                resizeMode="cover"
              />
            )}
          </View>
          <View style={styles.soundMatchCopy}>
            <Text
              numberOfLines={1}
              style={[styles.matchName, { color: colors.textPrimary }]}
            >
              {displayName}
            </Text>
            {scientific ? (
              <Text
                numberOfLines={1}
                style={[
                  styles.soundScientific,
                  { color: colors.textSecondary },
                ]}
              >
                {scientific}
              </Text>
            ) : null}
            <Text
              numberOfLines={1}
              style={[styles.soundMeta, { color: colors.textSecondary }]}
            >
              {soundStamp} • {soundPlace}
            </Text>
          </View>
          {soundUrls?.length ? (
            <SoundPlayButton
              isPlaying={isPlaying}
              onPress={() => {
                void toggleSound(itemKey, soundUrls);
              }}
            />
          ) : (
            <View style={styles.soundPlaySpacer} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderMatchItem = ({ item, index }: { item: any; index: number }) => {
    const displayName = getMatchDisplayName(item);
    const accuracyPercent = matchAccuracyPercent(item);
    const imageUri = getMatchImageUri(item);
    const itemKey = item.id ?? item._id ?? `match-${index}`;
    const archetypeId = getMatchArchetypeId(item);
    const isWishlisted = archetypeId != null && favorites.includes(archetypeId);
    const thumbnailError = imageErrorKeys.has(String(itemKey));
    const cardBg = isDark ? colors.surfacePrimary : APP_COLORS.surfaceWhite;
    const cardBorder = isDark ? colors.border0 : APP_COLORS.borderLight;

    if (useNewMatchCards) {
      const nested = item?.match ?? {};
      const scientificName = getMushroomDisplayScientificFromFields({
        ...nested,
        ...item,
        scientificName:
          item?.scientificName ??
          nested.scientificName ??
          nested.verbatimScientificName,
      });
      const cardSoundUrls = [
        ...(Array.isArray(item?.soundUrls) ? item.soundUrls : []),
        ...(Array.isArray(item?.match?.soundUrls) ? item.match.soundUrls : []),
      ].filter((u): u is string => typeof u === "string" && u.trim().length > 0);
      return (
        <TopFiveMatchCard
          soundControl={
            cardSoundUrls.length > 0 ? (
              <SoundPlayButton
                volumeToggle
                size={32}
                isPlaying={playingId === String(itemKey)}
                accessibilityLabel={`${
                  playingId === String(itemKey) ? "Mute" : "Play"
                } ${displayName} sound`}
                onPress={() => {
                  void toggleSound(String(itemKey), cardSoundUrls);
                }}
              />
            ) : undefined
          }
          autoplayPaused={autoplayPaused}
          name={displayName}
          scientificName={scientificName}
          imageUrls={topMatchImageUrls(item)}
          wishlisted={isWishlisted}
          onPress={() => handleMatchPress(item, index)}
          onWishlistPress={() => {
            void handleWishlistPress(item);
          }}
        />
      );
    }

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => handleMatchPress(item, index ?? 0)}
        style={styles.matchCardWrap}
      >
        <View
          collapsable={false}
          style={[
            styles.matchCard,
            {
              borderColor: cardBorder,
              backgroundColor: cardBg,
            },
          ]}
        >
          <View style={styles.matchInfo} collapsable={false}>
            <Text
              variant="body"
              size="medium"
              weight="bold"
              numberOfLines={2}
              style={[styles.matchName, { color: colors.textPrimary }]}
            >
              {displayName}
            </Text>
            {accuracyPercent != null ? (
              <View style={styles.accuracyBlock}>
                <Text
                  style={[styles.accuracyValue, { color: colors.textPrimary }]}
                >
                  {accuracyPercent}%
                </Text>
                <Text
                  style={[
                    styles.accuracyLabel,
                    { color: isDark ? "#D1D1D1" : colors.textSecondary },
                  ]}
                >
                  {CAMERA_STRINGS.results.accuracyScore}
                </Text>
              </View>
            ) : null}
          </View>

          <View
            style={[
              styles.thumbnailWrap,
              { backgroundColor: colors.surfaceVariant },
            ]}
          >
            {imageUri && !thumbnailError ? (
              <CachedRemoteImage
                uri={imageUri}
                style={styles.matchThumbnail}
                resizeMode="cover"
                priority="high"
                onError={() =>
                  setImageErrorKeys((prev) =>
                    new Set(prev).add(String(itemKey))
                  )
                }
              />
            ) : (
              <AppImage
                source={Images.card_image_placeholder}
                style={styles.matchThumbnail}
                resizeMode="cover"
              />
            )}
            <TouchableOpacity
              style={[
                styles.starBadge,
                {
                  backgroundColor: isDark
                    ? colors.surfacePrimary
                    : APP_COLORS.surfaceWhite,
                },
              ]}
              activeOpacity={0.85}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => {
                void handleWishlistPress(item);
              }}
              accessibilityRole="button"
              accessibilityLabel={
                isWishlisted ? "Remove from wishlist" : "Add to wishlist"
              }
            >
              <AppImage
                key={isWishlisted ? "star-filled" : "star-empty"}
                source={
                  isWishlisted ? Images.wishlistStarFilled : Images.wishlistStar
                }
                style={styles.starIcon}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <>
      <View
        style={[
          styles.container,
          {
            backgroundColor: isPhotoTopFive
              ? colors.surfacePrimary
              : colors.background,
          },
        ]}
      >
        {fromSound ? <FindYourBirdBackground /> : null}
        <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
          <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
          <View style={[styles.header, isPhotoTopFive && styles.photoHeader]}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={handleBack}
              style={styles.backButton}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              {isPhotoTopFive ? (
                <Back />
              ) : (
                <NavBackIcon color={colors.textPrimary} />
              )}
            </TouchableOpacity>
            {fromSound ? (
              <View style={styles.headerCenterFlex} />
            ) : (
              <Text
                variant="title"
                size="medium"
                weight="bold"
                style={[styles.headerTitle, { color: colors.textPrimary }]}
              >
                {isPhotoTopFive ? "Top 5 Matches" : screenTitle}
              </Text>
            )}
            {fromSound ? (
              <TouchableOpacity
                onPress={() => setShowMenu((open) => !open)}
                style={styles.backButton}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="More options"
              >
                <MaterialIcons
                  name="more-horiz"
                  size={24}
                  color={colors.textPrimary}
                />
              </TouchableOpacity>
            ) : (
              <View style={styles.headerSpacer} />
            )}
          </View>

          {fromSound && showMenu ? (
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
                    void handleShareTopMatch();
                  }}
                >
                  {isDark ? (
                    <DetailsMoreShareDark width={20} height={20} />
                  ) : (
                    <DetailsMoreShareLight width={20} height={20} />
                  )}
                  <Text
                    variant="body"
                    size="medium"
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
                    variant="body"
                    size="medium"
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

          {showLocationBanner && !isPhotoTopFive ? (
            <View style={styles.locationBannerWrap}>
              <IdentificationLocationBanner
                variant="results"
                permissionGranted={showLocationAsGranted}
                locationLabel={locationLabel}
                onToggleLocation={handleLocationToggle}
                onPressLocation={handlePressSetLocation}
              />
            </View>
          ) : null}

          <SynchronizedMatchAutoplay
            paused={autoplayPaused}
            expectedCount={isPhotoTopFive ? Math.min(matches.length, 5) : 0}
          >
            <FlatList
              onScrollBeginDrag={() => {
                setAutoplayPaused(true);
              }}
              data={listMatches}
              extraData={[favorites, playingId, recordingNote, autoplayPaused]}
              keyExtractor={(item, index) =>
                item.id ?? item._id ?? `match-${index}`
              }
              renderItem={fromSound ? renderSoundMatchItem : renderMatchItem}
              contentContainerStyle={[
                styles.list,
                isPhotoTopFive && styles.photoList,
              ]}
              style={styles.listFlex}
              showsVerticalScrollIndicator={false}
              onMomentumScrollBegin={() => setAutoplayPaused(true)}
              onMomentumScrollEnd={() => setAutoplayPaused(false)}
              onScrollEndDrag={(event) => {
                if (Math.abs(event.nativeEvent.velocity?.y ?? 0) < 0.1)
                  setAutoplayPaused(false);
              }}
              initialNumToRender={useNewMatchCards ? 5 : 4}
              maxToRenderPerBatch={3}
              windowSize={5}
              removeClippedSubviews={false}
              ListHeaderComponent={
                isPhotoTopFive ? (
                  <View style={styles.photoIntro}>
                    <IdentificationLocationBanner
                      variant="top-matches"
                      permissionGranted={showLocationAsGranted}
                      locationLabel={locationLabel}
                      onToggleLocation={handleLocationToggle}
                      onPressLocation={handlePressSetLocation}
                    />
                    <Text
                      style={[
                        styles.photoIntroTitle,
                        { color: colors.textPrimary },
                      ]}
                    >
                      Choose Your Bird Match
                    </Text>
                    <Text
                      style={[
                        styles.photoIntroBody,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Select the closest match from the options below
                    </Text>
                  </View>
                ) : fromSound ? (
                  <View style={styles.soundHeader}>
                    {audioUri ? (
                      <SoundSampleCard
                        durationSec={audioDurationSec}
                        stamp={soundStamp}
                        place={soundPlace}
                        birdCount={matches.length}
                        audioUri={audioUri}
                        isPlaying={playingId === "user-recording"}
                        onTogglePlay={() => {
                          void toggleSound("user-recording", [audioUri]);
                        }}
                      />
                    ) : null}
                    <IdentificationLocationBanner
                      variant="results"
                      permissionGranted={showLocationAsGranted}
                      locationLabel={locationLabel}
                      prompt={soundCopy.enableLocation}
                      onToggleLocation={handleLocationToggle}
                      onPressLocation={handlePressSetLocation}
                    />
                    {savedToUnknown ? (
                      <SoundRecordingNoteCard
                        note={recordingNote}
                        onPressEdit={() => setShowAddNote(true)}
                      />
                    ) : null}
                    <Text
                      style={[
                        styles.soundSectionTitle,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {soundCopy.possibleMatches.replace(
                        "{count}",
                        String(matches.length)
                      )}
                    </Text>
                  </View>
                ) : null
              }
              ListFooterComponent={
                fromStepByStep ? (
                  <>
                    {stepVisibleCount < stepMatches.length ? (
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={wizardCopy.seeMoreResults}
                        onPress={() =>
                          setStepVisibleCount((count) =>
                            Math.min(
                              stepMatches.length,
                              count + STEP_BY_STEP_PAGE
                            )
                          )
                        }
                        style={styles.stepResultsToggle}
                      >
                        <Text style={styles.stepResultsToggleLabel}>
                          {wizardCopy.seeMoreResults}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                    {stepVisibleCount > STEP_BY_STEP_PAGE ? (
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={wizardCopy.seeLessResults}
                        onPress={() =>
                          setStepVisibleCount((count) =>
                            Math.max(
                              STEP_BY_STEP_PAGE,
                              count - STEP_BY_STEP_PAGE
                            )
                          )
                        }
                        style={styles.stepResultsToggle}
                      >
                        <Text style={styles.stepResultsToggleLabel}>
                          {wizardCopy.seeLessResults}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                    <WizardSectionDivider />
                    <WizardAnswersFooter
                      rows={wizardAnswerRows}
                      answersTitle={wizardCopy.yourAnswers}
                      answersSubtitle={wizardCopy.yourAnswersSubtitle}
                      editLabel={wizardCopy.edit}
                      cantFindTitle={wizardCopy.cantFindTitle}
                      cantFindBody={wizardCopy.cantFindBody}
                      reportLabel={wizardCopy.reportNoMatches}
                      onEdit={handleEditAnswer}
                      onReport={() => setShowReportModal(true)}
                      hideCantFind={pinCantFindFooter}
                    />
                  </>
                ) : fromSound ? (
                  <>

                    <SoundMatchesFooter
                      onSave={() => {
                        void handleSaveRecording();
                      }}
                      onReport={() => setShowReportModal(true)}
                      hideCantFind={pinCantFindFooter}
                    />
                  </>
                ) : isPhotoTopFive && matches.length > 0 ? (
                  <NoMatchFeedback
                    names={matches.slice(0, 5).map(getMatchDisplayName)}
                    colors={colors}
                  />
                ) : null
              }
            />
          </SynchronizedMatchAutoplay>

          {pinCantFindFooter ? (
            <View style={styles.pinnedCantFindWrap}>
              {fromStepByStep ? (
                <WizardCantFindSection
                  cantFindTitle={wizardCopy.cantFindTitle}
                  cantFindBody={wizardCopy.cantFindBody}
                  reportLabel={wizardCopy.reportNoMatches}
                  onReport={() => setShowReportModal(true)}
                />
              ) : (
                <SoundCantFindSection
                  onSave={() => {
                    void handleSaveRecording();
                  }}
                  onReport={() => setShowReportModal(true)}
                />
              )}
            </View>
          ) : null}
        </SafeAreaView>
        {fromSound && savedToUnknown ? (
          // Figma "Toast message" (9380:171249): same light success toast in both modes.
          <View
            style={[
              styles.savedBanner,
              {
                bottom: savedToastBottom,
                backgroundColor: isDark
                  ? SAVED_TOAST.surfaceDark
                  : SAVED_TOAST.surface,
              },
            ]}
          >
            <Text allowFontScaling={false} style={styles.savedText}>
              {soundCopy.savedToUnknown}
            </Text>
            <View style={styles.savedActions}>
              <TouchableOpacity
                disabled={savingRecording}
                onPress={() => {
                  if (!savedRecordingId || savingRecording) return;
                  setSavingRecording(true);
                  void mushroomSpecimenService
                    .deleteSpecimen(savedRecordingId)
                    .then(() => {
                      setSavedToUnknown(false);
                      setSavedRecordingId(null);
                      setRecordingNote("");
                    })
                    .catch(() =>
                      showToast(
                        "Could not undo the saved recording. Please try again.",
                        "error"
                      )
                    )
                    .finally(() => setSavingRecording(false));
                }}
                hitSlop={HIT_SLOP.SMALL}
                style={styles.savedUndoButton}
                accessibilityRole="button"
              >
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.savedUndo,
                    isDark && { color: SAVED_TOAST.undoDark },
                  ]}
                >
                  {soundCopy.undo}
                </Text>
              </TouchableOpacity>
              <View
                style={[
                  styles.savedDivider,
                  isDark && { backgroundColor: SAVED_TOAST.dividerDark },
                ]}
              />
              <TouchableOpacity
                onPress={() => setSavedToUnknown(false)}
                hitSlop={HIT_SLOP.SMALL}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <CloseIcon
                  variant="plain"
                  size={20}
                  color={isDark ? SAVED_TOAST.closeDark : SAVED_TOAST.close}
                />
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </View>

      <RemoveFromWishlistConfirmation
        confirmationRequired={!isPhotoTopFive}
        visible={showRemoveWishlistConfirm}
        onClose={() => {
          setShowRemoveWishlistConfirm(false);
          setPendingWishlistRemove(null);
        }}
        onConfirm={handleConfirmWishlistRemove}
        birdName={pendingWishlistRemove?.name}
      />
      <ReportModal
        visible={showReportModal}
        variant="bird"
        title={fromSound ? soundCopy.reportTitle : wizardCopy.reportTitle}
        description={
          fromSound ? soundCopy.reportDescription : wizardCopy.reportDescription
        }
        onClose={() => setShowReportModal(false)}
        onSubmit={async (message) => {
          const names = matches
            .slice(0, 5)
            .map((match) => getDisplayName(match))
            .filter(Boolean);
          const context = fromSound
            ? "No matching bird from sound identification"
            : fromStepByStep
            ? "No matching bird from step-by-step"
            : "No matching bird from identification";
          try {
            await sendRatingFeedback({
              domain: "Birds",
              message: `${context}. Shown matches: ${names.join(
                ", "
              )}\n${message}`,
              source: fromSound
                ? "sound_possible_matches_report"
                : fromStepByStep
                ? "wizard_possible_matches_report"
                : "photo_possible_matches_report",
            });
            showToast(
              fromSound ? soundCopy.reportSent : wizardCopy.reportSent,
              "success"
            );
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
          if (savingRecording) return;
          setShowAddNote(false);
        }}
        onContinue={(note) => {
          void handleNoteContinue(note);
        }}
      />
    </>
  );
};

const STEP_BY_STEP_PAGE = 5;
const STEP_BY_STEP_MAX = 25;

/** Figma "Toast message" colours (9380:171249). Dark fill from design: rgba(18, 47, 30, 1). */
const SAVED_TOAST = {
  surface: "#EBFFF2", // Surface-success (light)
  surfaceDark: "rgba(18, 47, 30, 1)", // #122F1E
  text: "#22C55E", // Text & icon-Success (both modes)
  undo: "#091B21", // Button text secondary (light)
  undoDark: "#FFFFFF",
  divider: "#B0B0B0",
  dividerDark: "#333333",
  close: "#5D5D5D",
  closeDark: "#FFFFFF",
} as const;

const styles = StyleSheet.create({
  soundCardAccessory: { flexDirection: "row", alignItems: "center", gap: 8 },
  soundCardMetadata: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  photoHeader: { paddingVertical: 0, minHeight: 52 },
  photoList: { paddingTop: 12 },
  photoIntro: { paddingBottom: 16 },
  photoIntroTitle: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    lineHeight: 24,
    marginTop: 20,
    marginBottom: 8,
  },
  photoIntroBody: { fontFamily: FONTS.regular, fontSize: 14, lineHeight: 20 },
  container: {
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
  backButton: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  headerSpacer: {
    width: 44,
  },
  /** Pushes sound-mode ⋯ menu to the top-right (fixed-width spacer left it next to back). */
  headerCenterFlex: {
    flex: 1,
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontFamily: FONTS.bold,
    fontSize: 18,
    lineHeight: 24,
  },
  locationBannerWrap: {
    paddingHorizontal: LIST_HORIZONTAL_PADDING,
    paddingBottom: 8,
  },
  list: {
    paddingHorizontal: LIST_HORIZONTAL_PADDING,
    paddingTop: 8,
    paddingBottom: 24,
  },
  listFlex: {
    flex: 1,
  },
  stepResultsToggle: {
    alignItems: "center",
    paddingVertical: 12,
  },
  stepResultsToggleLabel: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "600",
  },
  pinnedCantFindWrap: {
    paddingHorizontal: LIST_HORIZONTAL_PADDING,
    paddingTop: 8,
    paddingBottom: 12,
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
    marginLeft: 4,
  },
  matchCardWrap: {
    width: "100%",
    marginBottom: 16,
  },
  matchCard: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: "hidden",
  },
  matchInfo: {
    flex: 1,
    minWidth: 0,
    zIndex: 1,
    justifyContent: "center",
    gap: 8,
    paddingVertical: 4,
  },
  matchName: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    lineHeight: 24,
  },
  accuracyBlock: {
    alignItems: "flex-start",
  },
  accuracyValue: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  accuracyLabel: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  thumbnailWrap: {
    width: CARD_IMAGE_WIDTH,
    height: CARD_IMAGE_HEIGHT,
    borderRadius: Radius.sm,
    overflow: "hidden",
    position: "relative",
  },
  matchThumbnail: {
    width: CARD_IMAGE_WIDTH,
    height: CARD_IMAGE_HEIGHT,
    borderRadius: Radius.sm,
  },
  starBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  starIcon: {
    width: 20,
    height: 20,
  },
  soundHeader: {
    gap: 12,
    paddingBottom: 12,
  },
  soundSectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    lineHeight: 24,
    marginTop: 4,
  },
  soundMatchCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  soundThumbWrap: {
    width: 64,
    height: 64,
    borderRadius: Radius.sm,
    overflow: "hidden",
  },
  soundThumb: {
    width: 64,
    height: 64,
    borderRadius: Radius.sm,
  },
  soundMatchCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  soundScientific: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16,
    fontStyle: "italic",
  },
  soundMeta: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  soundPlaySpacer: {
    width: 40,
    height: 40,
  },
  // Figma "Toast message": 335 wide, 48 high, radius 8, px12/py4, gap 16.
  // Bottom offset is set at render time from the safe-area inset (Figma 44 on iPhone).
  savedBanner: {
    position: "absolute",
    left: 20,
    right: 20,
    height: 48,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    shadowColor: "#000000",
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  savedText: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 14,
    lineHeight: 20,
    color: SAVED_TOAST.text,
  },
  savedActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  savedUndoButton: {
    height: 32,
    paddingHorizontal: 8,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  savedUndo: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    lineHeight: 20,
    color: SAVED_TOAST.undo,
  },
  savedDivider: {
    width: 1,
    height: 32,
    backgroundColor: SAVED_TOAST.divider,
  },
});
