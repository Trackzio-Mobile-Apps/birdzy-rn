import { getResponsiveGridColumns } from "@/utils/responsiveLayout";
import { useWindowDimensions } from "react-native";
/**
 * Collection Details Screen
 */

import React, { useState, useMemo, useCallback, useEffect } from "react";
import { View, StyleSheet, FlatList, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import {
  useNavigation,
  useRoute,
  useFocusEffect,
  RouteProp,
  CompositeNavigationProp,
} from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import Svg, { Path } from "react-native-svg";
import { useTheme, useIsDark } from "../../../hooks/useTheme";
import { useStrings } from "../../../hooks/useStrings";
import { Text, NavBackIcon } from "../../../atoms";
import {
  SearchBar,
  ActiveFilterChips,
  FilterActionButton,
} from "../../../molecules";
import FilterModal from "../../../organisms/FilterModal/FilterModal";
import {
  CollectionStackParamList,
  RootStackParamList,
} from "../../../navigation/types";
import { screenStyles } from "../../../styles/common";
import { EmptyState } from "../../../molecules";
import {
  EmptyCollectionContent,
  RenameCollectionBottomSheet,
} from "../components";
import { useIdentificationEntry } from "../../camera/IdentificationEntryProvider";
import { AppCard } from "../../../components/shared";
import { FilterState } from "../../../organisms/FilterModal/types";
import { useFeatureConfig } from "../../../config/context";
import { collectionService } from "../../../services/collection/collection.service";
import { mushroomSpecimenService } from "../../../services/specimen/mushroomSpecimen.service";
import { archetypeService } from "../../../services/archetype/archetype.service";
import {
  getDisplayName,
  getMushroomDisplayScientificFromFields,
} from "../../../utils/mushroomDisplayUtils";
import { CardSkeleton } from "../../../components/skeleton";
import { useCollectionInvalidationStore } from "../collectionInvalidation.store";
import { analyticsService } from "../../../services/analytics/analytics.service";
import { EVENTS } from "../../../services/analytics/analytics.events";

import { spacing } from "../../../design-system/spacing";
import { FONTS } from "../../../common/typography";
import { DeleteCollectionConfirmation } from "../../../components/DeleteCollectionConfirmation";
import {
  getSpecimenDisplayImageUrls,
  isSystemCollectionName,
  looksLikeMongoCollectionId,
  resolveArchetypeIdFromSpecimen,
} from "../collection.utils";
import { useBackHandler } from "../../../utils/backHandler";
import { FLATLIST_CONFIG } from "../../../constants/appConstants";

/** Figma pencil-edit-01, drawn at its 14.83 source size inside a 20pt slot. */
function CollectionMenuPencil({ color }: { color: string }) {
  return (
    <View style={styles.menuIconSlot}>
      <Svg width={14.8333} height={14.8333} viewBox="0 0 14.8333 14.8333" fill="none">
        <Path
          d="M12.4314 4.73826L5.5698 11.5998C4.69872 12.4709 4.26317 12.9064 3.73242 13.203C3.20168 13.4996 1.94842 13.798 0.750015 14.0833C1.03535 12.8849 1.33374 11.6317 1.63032 11.1009C1.9269 10.5702 2.36245 10.1346 3.23354 9.26354L10.0951 2.40199L11.2632 1.23386C11.9084 0.588715 12.9543 0.588714 13.5995 1.23386C14.2446 1.879 14.2446 2.92498 13.5995 3.57013L12.4314 4.73826ZM10.0951 2.40199L12.4314 4.73826"
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M6.58335 14.0833H11.5833"
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

/** Figma delete-02, drawn at its 16.5×18.17 source size inside a 20pt slot. */
function CollectionMenuTrash() {
  return (
    <View style={styles.menuIconSlot}>
      <Svg width={16.5} height={18.1667} viewBox="0 0 16.5 18.1667" fill="none">
        <Path
          d="M14.5 3.66667L13.9836 12.0209C13.8516 14.1554 13.7856 15.2226 13.2506 15.9899C12.9861 16.3692 12.6455 16.6894 12.2506 16.93C11.4518 17.4167 10.3825 17.4167 8.24395 17.4167C6.1026 17.4167 5.03192 17.4167 4.23254 16.9291C3.83733 16.6881 3.49666 16.3673 3.23224 15.9874C2.6974 15.2188 2.63288 14.1501 2.50384 12.0126L2 3.66667"
          stroke="#EF4444"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        <Path
          d="M0.75 3.66667H15.75M11.6298 3.66667L11.0609 2.49311C10.683 1.71355 10.494 1.32377 10.1681 1.08067C10.0958 1.02675 10.0192 0.978787 9.93919 0.937253C9.57826 0.750002 9.1451 0.750002 8.27877 0.750002C7.39069 0.750002 6.94665 0.750002 6.57974 0.945101C6.49842 0.988342 6.42082 1.03825 6.34774 1.09431C6.01803 1.34725 5.83386 1.7513 5.4655 2.55938L4.96077 3.66667"
          stroke="#EF4444"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        <Path
          d="M6.16667 12.8333L6.16667 7.83334"
          stroke="#EF4444"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        <Path
          d="M10.3333 12.8333L10.3333 7.83334"
          stroke="#EF4444"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

type CollectionDetailsScreenRouteProp = RouteProp<
  CollectionStackParamList,
  "CollectionDetails"
>;
type CollectionDetailsScreenNavigationProp = CompositeNavigationProp<
  NativeStackNavigationProp<CollectionStackParamList, "CollectionDetails">,
  NativeStackNavigationProp<RootStackParamList>
>;

export const CollectionDetailsScreen: React.FC = () => {
  const { width: windowWidth, fontScale } = useWindowDimensions();
  const gridColumns = getResponsiveGridColumns(windowWidth, fontScale);
  const theme = useTheme();
  const colors = theme.colors;
  const isDark = useIsDark();
  const Space = theme.spacing;
  const tabBarHeight = useBottomTabBarHeight();
  const listBottomPadding = tabBarHeight + Space[4];
  const navigation = useNavigation<CollectionDetailsScreenNavigationProp>();
  const route = useRoute<CollectionDetailsScreenRouteProp>();
  const { openIdentifyMethodChooser } = useIdentificationEntry();
  const { collectionId, collectionName, collectionData } = route.params || {};
  const _catalogueConfig = useFeatureConfig("catalogue");

  const [allMinerals, setAllMinerals] = useState<any[]>([]);
  const initialCount = (collectionData as { count?: number })?.count ?? 0;
  const [totalItemCount, setTotalItemCount] = useState(initialCount);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [showMenu, setShowMenu] = useState(false);
  const [showDeleteCollection, setShowDeleteCollection] = useState(false);
  const [showRenameCollection, setShowRenameCollection] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [resolvedTitle, setResolvedTitle] = useState<string | null>(null);
  const displayName = resolvedTitle ?? collectionName ?? "Collection";
  const strings = useStrings();

  const isSystemCollection = isSystemCollectionName(displayName);
  const canDeleteCollection =
    !isSystemCollection &&
    !!collectionId &&
    looksLikeMongoCollectionId(collectionId);
  const canRenameCollection = canDeleteCollection;

  // Map API specimen to mineral item for list (display name + image from utils).
  // Resolve relative imageUrls (e.g. "aquamarine_0.jpg") to full URLs via getMushroomImageUrlFromMatch so list images load.
  const mapSpecimenToMushroom = useCallback((specimen: any) => {
    const specimenId = specimen.specimenId ?? specimen._id;
    const archetypeId = resolveArchetypeIdFromSpecimen(
      specimen as Record<string, unknown>
    );
    const canonicalName =
      (specimen as { canonicalName?: string }).canonicalName ??
      specimen.scientificName;
    const resolvedUris = getSpecimenDisplayImageUrls({
      ...specimen,
      canonicalName,
    });
    const firstResolved = resolvedUris[0];
    return {
      id: specimenId,
      specimenId,
      archetypeId,
      name: getDisplayName(specimen),
      scientificName: getMushroomDisplayScientificFromFields(specimen) ?? "",
      image: firstResolved ? { uri: firstResolved } : undefined,
      imageUrls: resolvedUris.length > 0 ? resolvedUris : undefined,
      isWishlisted: !!specimen.isWishlisted,
    };
  }, []);

  // Search and filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<FilterState>({});
  const [showFilterModal, setShowFilterModal] = useState(false);
  const collectionInvalidationVersion = useCollectionInvalidationStore(
    (s) => s.version
  );
  const [filterApiData, setFilterApiData] = useState<
    Record<string, string[]> | undefined
  >(undefined);

  // Fetch filter options (same as catalogue) so collection filter modal has same options
  useEffect(() => {
    if (filterApiData) return;
    archetypeService
      .getFilterItems()
      .then((data) => {
        if (data && typeof data === "object") {
          const flat: Record<string, string[]> = {};
          Object.entries(data).forEach(([key, val]) => {
            if (Array.isArray(val) && val.length > 0) flat[key] = val;
          });
          setFilterApiData(flat);
        }
      })
      .catch(() => {});
  }, [filterApiData]);

  // Build API filter payload from FilterState (same keys as MushroomSpecimenFilterRequest)
  const apiFilterPayload = useMemo(() => {
    const f = filters ?? {};
    const hasAny = Object.keys(f).some((k) => (f[k]?.length ?? 0) > 0);
    if (!hasAny) return undefined;
    const payload: Record<string, string[]> = {};
    Object.entries(f).forEach(([key, val]) => {
      if (Array.isArray(val) && val.length > 0) payload[key] = val;
    });
    return payload;
  }, [filters]);

  // Fetch collection details: system collections use specimen filters; user-created use fetchAll + getDetails + specimens.
  useEffect(() => {
    const resolveUserCollectionId = async (
      name: string,
      idHint?: string
    ): Promise<string | undefined> => {
      if (idHint && looksLikeMongoCollectionId(idHint)) return idHint;
      const listResult = await collectionService.fetchAllCollections({
        pageNo: 0,
        pageSize: 50,
        search: name.trim() || undefined,
      });
      const match =
        listResult.data.find((c) => c.name === name) ??
        listResult.data.find(
          (c) => c.name.toLowerCase() === name.toLowerCase()
        );
      return match?.collectionId;
    };

    const loadCollection = async () => {
      if (!collectionId && !collectionName) {
        setIsLoading(false);
        return;
      }

      const name = (collectionName || collectionId || "") as string;

      try {
        setIsLoading(true);
        setResolvedTitle(null);

        // Identified, Wishlist, Owned: specimen filters (not GET /collections/getDetails)
        if (name === "Identified") {
          const response = await mushroomSpecimenService.fetchAllSpecimens(
            { isIdentified: [true], ...(apiFilterPayload || {}) } as any,
            { pageNo: 0, pageSize: 500 }
          );
          const mapped = response.data.map((s: any) =>
            mapSpecimenToMushroom(s)
          );
          setAllMinerals(mapped);
          setTotalItemCount(response.pagination?.totalCount ?? mapped.length);
          return;
        }
        if (name === "Wishlist") {
          const response = await mushroomSpecimenService.fetchAllSpecimens(
            { isWishlisted: [true], ...(apiFilterPayload || {}) } as any,
            { pageNo: 0, pageSize: 500 }
          );
          const mapped = response.data.map((s: any) =>
            mapSpecimenToMushroom(s)
          );
          setAllMinerals(mapped);
          setTotalItemCount(response.pagination?.totalCount ?? mapped.length);
          return;
        }
        if (name === "Owned") {
          const response = await mushroomSpecimenService.fetchAllSpecimens(
            { isWishlisted: [false], ...(apiFilterPayload || {}) } as any,
            { pageNo: 0, pageSize: 500 }
          );
          const ownedOnly = response.data.filter(
            (s: any) => s.isWishlisted !== true
          );
          const mapped = ownedOnly.map((s: any) => mapSpecimenToMushroom(s));
          setAllMinerals(mapped);
          setTotalItemCount(response.pagination?.totalCount ?? mapped.length);
          return;
        }

        // User-created: resolve id via GET /core/collections/fetchAll, then GET /core/collections/getDetails/:id
        const resolvedId = await resolveUserCollectionId(name, collectionId);
        if (!resolvedId) {
          setAllMinerals(collectionData?.minerals || []);
          setTotalItemCount((collectionData as { count?: number })?.count ?? 0);
          return;
        }

        const details = await collectionService.getCollectionDetails(
          resolvedId
        );
        if (details.name) setResolvedTitle(details.name);

        const specimensFromDetails = Array.isArray(details.specimens)
          ? details.specimens
          : [];

        if (specimensFromDetails.length > 0) {
          const mappedMushrooms = specimensFromDetails.map((s: any) =>
            mapSpecimenToMushroom(s)
          );
          setAllMinerals(mappedMushrooms);
          setTotalItemCount(details.specimenCount ?? mappedMushrooms.length);
          return;
        }

        const specimenResponse =
          await mushroomSpecimenService.fetchAllSpecimens(
            {
              _collections: [resolvedId],
              ...(apiFilterPayload || {}),
            } as any,
            { pageNo: 0, pageSize: 500, collectionId: resolvedId }
          );
        const specimens = specimenResponse.data || [];
        const mappedMushrooms = specimens.map((s: any) =>
          mapSpecimenToMushroom(s)
        );
        setAllMinerals(mappedMushrooms);
        setTotalItemCount(
          specimenResponse.pagination?.totalCount ??
            details.specimenCount ??
            mappedMushrooms.length ??
            (collectionData as { count?: number })?.count ??
            0
        );
      } catch (error) {
        console.error("Error loading collection:", error);
        setAllMinerals(collectionData?.minerals || []);
        const fallbackCount =
          (collectionData as { count?: number })?.count ?? 0;
        setTotalItemCount(fallbackCount);
      } finally {
        setIsLoading(false);
      }
    };

    loadCollection();
  }, [
    collectionId,
    collectionName,
    collectionData,
    mapSpecimenToMushroom,
    apiFilterPayload,
    refreshKey,
    collectionInvalidationVersion,
  ]);

  useFocusEffect(
    useCallback(() => {
      setRefreshKey((k) => k + 1);
    }, [])
  );

  // Calculate active filter count
  const totalFilterCount = useMemo(
    () =>
      Object.values(filters).reduce(
        (sum, values) => sum + (values?.length ?? 0),
        0
      ),
    [filters]
  );

  const removeFilterValue = useCallback((filterKey: string, value: string) => {
    setFilters((prev) => {
      const next = { ...prev };
      const arr = (next[filterKey] || []).filter((v) => v !== value);
      if (arr.length === 0) delete next[filterKey];
      else next[filterKey] = arr;
      return next;
    });
  }, []);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.navigate("CollectionMain", {});
  }, [navigation]);

  useBackHandler({
    enabled: true,
    onBackPress: () => {
      handleBack();
      return true;
    },
    priority: 5,
  });

  // Filter minerals based on search and filters
  const minerals = useMemo(() => {
    let filtered = allMinerals;

    // Apply search query
    if (searchQuery.trim()) {
      filtered = filtered.filter(
        (item) =>
          item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.scientificName.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply filters (in real app, this would filter based on item properties)
    // For now, just return filtered by query

    return filtered;
  }, [allMinerals, searchQuery, filters]);

  // From collection details: behave like identification (Identified / created / Owned) or like catalogue (Wishlist) so Go Pro and UI match.
  const handleItemPress = useCallback(
    (item: (typeof allMinerals)[0]) => {
      analyticsService.logEvent(EVENTS.sub_collection_item, {
        collection_name: displayName,
      });
      const hasArchetypeId = !!item.archetypeId;
      const isFromWishlist = displayName === "Wishlist";
      const isUserCreatedCollection =
        !isFromWishlist &&
        displayName !== "Identified" &&
        displayName !== "Owned";
      // User-created collection: always pass specimen id so MineralDetails calls specimen getDetails API
      const useSpecimenId = isUserCreatedCollection || !hasArchetypeId;
      navigation.navigate("BirdDetails", {
        birdId: useSpecimenId
          ? item.specimenId ?? item.id
          : item.archetypeId!,
        source: isFromWishlist ? "catalogue" : "collection",
        collectionName: displayName,
        collectionId: collectionId,
        fromCollectionDetails: true,
        ...(useSpecimenId ? { idType: "specimen" as const } : {}),
        specimenId: item.specimenId ?? item.id,
      });
    },
    [navigation, displayName]
  );

  const renderItem = useCallback(
    ({
      item,
      index: _index,
    }: {
      item: (typeof allMinerals)[0];
      index: number;
    }) => {
      // Note: Reminders removed - not needed for rocks/minerals app
      // This is kept for backward compatibility with AppCard component
      const remindersCount = 0; // Always 0 for minerals

      return (
        <View
          style={[
            styles.itemCardWrapper,
            gridColumns === 1 && { width: "100%" },
          ]}
        >
          <AppCard
            image={
              item.image
                ? typeof item.image === "object" &&
                  item.image !== null &&
                  "uri" in item.image
                  ? (item.image as { uri: string })
                  : { uri: String(item.image) }
                : undefined
            }
            imageUrls={item.imageUrls}
            title={item.name}
            subtitle={item.scientificName}
            remindersCount={remindersCount}
            onPress={() => handleItemPress(item)}
            style={styles.cardFill}
          />
        </View>
      );
    },
    [gridColumns, handleItemPress, allMinerals]
  );

  const handleApplyFilters = (newFilters: FilterState, hasFilters: boolean) => {
    analyticsService.logEvent(EVENTS.filter_field_selected_collection, {
      collection_name: displayName,
      filter_fields: Object.keys(newFilters)
        .filter((k) => (newFilters[k]?.length ?? 0) > 0)
        .join(","),
    });
    setFilters(hasFilters ? newFilters : {});
    setShowFilterModal(false);
  };

  const handleClearFilters = () => {
    setFilters({});
  };

  const handleDeleteCollection = useCallback(() => {
    setShowMenu(false);
    setShowDeleteCollection(true);
  }, []);

  const handleRenameCollection = useCallback(() => {
    setShowMenu(false);
    setShowRenameCollection(true);
  }, []);

  const handleCollectionRenamed = useCallback(
    (name: string) => {
      setResolvedTitle(name);
      useCollectionInvalidationStore.getState().invalidate();
      analyticsService.logEvent(EVENTS.collection_action, {
        action: "rename",
        collection_id: collectionId,
      });
      analyticsService.logEvent(EVENTS.rename_collection, {
        collection_id: collectionId,
      });
    },
    [collectionId]
  );

  const handleConfirmDeleteCollection = useCallback(async () => {
    if (!collectionId) return;
    setIsDeleting(true);
    try {
      await collectionService.deleteCollection(collectionId);
      analyticsService.logEvent(EVENTS.collection_action, {
        action: "delete",
        collection_id: collectionId,
      });
      analyticsService.logEvent(EVENTS.delete_collection, {
        collection_id: collectionId,
      });
      setShowDeleteCollection(false);
      navigation.goBack();
    } catch (err) {
      if (__DEV__) console.error("Delete collection failed:", err);
      setIsDeleting(false);
    }
  }, [collectionId, navigation]);

  // Show search/filter for Identified, Owned, Wishlist, or any collection with more than two rocks (use max of totalItemCount and allMinerals.length so filter shows even when one source is stale)
  const effectiveItemCount = Math.max(totalItemCount, allMinerals.length);
  const showSearchFilter =
    displayName === "Identified" ||
    displayName === "Owned" ||
    displayName === "Wishlist" ||
    effectiveItemCount >= 2;

  const isWishlistCollection = displayName === "Wishlist";
  const isCollectionEmpty = allMinerals.length === 0;

  const handleEmptyCtaPress = useCallback(() => {
    if (isWishlistCollection) {
      navigation.getParent()?.navigate("MainTabs", {
        screen: "Catalogue",
        params: { screen: "CatalogueMain" },
      });
      return;
    }
    // Same Choose a Method sheet as the Identify tab (Sound / Photo / Step-by-step).
    openIdentifyMethodChooser();
  }, [navigation, isWishlistCollection, openIdentifyMethodChooser]);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.surfaceSecondary }]}
      edges={["top"]}
    >
      {/* Header */}
      <View style={[screenStyles.header, { paddingHorizontal: Space[6] }]}>
        <TouchableOpacity
          onPress={handleBack}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <NavBackIcon color={colors.textPrimary} />
        </TouchableOpacity>
        <Text
          variant="title"
          size="large"
          weight="medium"
          style={{ flex: 1, marginLeft: Space[4] }}
        >
          {`${displayName} (${totalItemCount})`}
        </Text>
        {canDeleteCollection ? (
          <TouchableOpacity
            onPress={() => setShowMenu((prev) => !prev)}
            style={styles.menuButton}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            disabled={isDeleting}
          >
            <MaterialIcons
              name="more-horiz"
              size={24}
              color={colors.textPrimary}
            />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 24 }} />
        )}
      </View>

      {/* Three-dots menu overlay + dropdown */}
      {showMenu && canRenameCollection && (
        <>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setShowMenu(false)}
          />
          <View
            style={[
              styles.menuDropdown,
              isDark ? styles.menuDropdownDark : styles.menuDropdownLight,
            ]}
          >
            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleRenameCollection}
              activeOpacity={0.7}
            >
              <CollectionMenuPencil color={isDark ? "#D1D1D1" : "#5D5D5D"} />
              <Text
                style={[
                  styles.menuLabel,
                  { color: isDark ? "#D1D1D1" : "#5D5D5D" },
                ]}
              >
                {strings.collection.buttons.renameCollection}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleDeleteCollection}
              activeOpacity={0.7}
            >
              <CollectionMenuTrash />
              <Text style={[styles.menuLabel, styles.menuDeleteLabel]}>
                {strings.collection.buttons.deleteCollection}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {collectionId && (
        <RenameCollectionBottomSheet
          visible={showRenameCollection}
          onClose={() => setShowRenameCollection(false)}
          collectionId={collectionId}
          initialName={displayName}
          onRenamed={handleCollectionRenamed}
        />
      )}

      <DeleteCollectionConfirmation
        visible={showDeleteCollection}
        onClose={() => setShowDeleteCollection(false)}
        onConfirm={handleConfirmDeleteCollection}
        isLoading={isDeleting}
      />

      {/* Search Bar and Filter - hidden when collection has no items yet */}
      {showSearchFilter && !isCollectionEmpty && (
        <>
          <View
            style={{
              paddingHorizontal: Space[6],
              marginBottom: Space[2],
              flexDirection: "row",
              gap: Space[2],
            }}
          >
            <View style={{ flex: 1 }}>
              <SearchBar
                value={searchQuery}
                onChangeText={setSearchQuery}
                onClear={() => setSearchQuery("")}
                placeholder="Find bird by name"
                showFilterButton={false}
              />
            </View>
            <FilterActionButton
              filterCount={totalFilterCount}
              onPress={() => {
                analyticsService.logEvent(EVENTS.filter_sub_collection, {
                  collection_name: displayName,
                });
                setShowFilterModal(true);
              }}
            />
          </View>

          <ActiveFilterChips
            filters={filters}
            onOpenFilters={() => setShowFilterModal(true)}
            onRemoveFilterValue={removeFilterValue}
            resultsHeading={strings.catalogue.screen.results}
            contentPaddingHorizontal={Space[6]}
          />
        </>
      )}

      <View style={styles.body}>
        {/* Minerals Grid - Same layout as Catalogue */}
        {isLoading ? (
          <View
            style={[styles.skeletonContainer, { paddingHorizontal: Space[6] }]}
          >
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <View key={i} style={styles.skeletonItem}>
                <CardSkeleton height={220} borderRadius={12} />
              </View>
            ))}
          </View>
        ) : minerals.length === 0 ? (
          <View style={styles.emptyContainer}>
            {isCollectionEmpty ? (
              <EmptyCollectionContent
                subtitle={
                  isWishlistCollection
                    ? strings.collection.emptyStates.noWishlist.subtitle
                    : strings.collection.emptyStates.emptyCollection.message
                }
                ctaLabel={
                  strings.collection.emptyStates.emptyCollection.addBird
                }
                onCtaPress={handleEmptyCtaPress}
              />
            ) : (
              <EmptyState
                title={
                  strings.collection.emptyStates.emptyCollection.noSearchResults
                }
              />
            )}
          </View>
        ) : (
          <FlatList
            data={minerals}
            numColumns={gridColumns}
            key={`collection-grid-${gridColumns}`}
            keyExtractor={(item, index) => item.id ?? `mineral-${index}`}
            renderItem={renderItem}
            columnWrapperStyle={
              gridColumns > 1
                ? [styles.columnWrapper, { paddingHorizontal: Space[6] }]
                : undefined
            }
            contentContainerStyle={[
              screenStyles.scrollContent,
              { paddingTop: 8, paddingBottom: listBottomPadding },
            ]}
            showsVerticalScrollIndicator={false}
            initialNumToRender={FLATLIST_CONFIG.INITIAL_NUM_TO_RENDER}
            maxToRenderPerBatch={FLATLIST_CONFIG.MAX_TO_RENDER_PER_BATCH}
            windowSize={FLATLIST_CONFIG.WINDOW_SIZE}
            removeClippedSubviews={FLATLIST_CONFIG.REMOVE_CLIPPED_SUBVIEWS}
            updateCellsBatchingPeriod={
              FLATLIST_CONFIG.UPDATE_CELLS_BATCHING_PERIOD
            }
          />
        )}
      </View>

      {/* Filter Modal */}
      {showSearchFilter && (
        <FilterModal
          visible={showFilterModal}
          onClose={() => setShowFilterModal(false)}
          filterDataFromApi={filterApiData}
          onApplyFilters={handleApplyFilters}
          clearAllFilters={handleClearFilters}
          defaultFilters={filters}
          comingFrom="global_collection"
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
  itemCardWrapper: {
    width: "48%",
    flex: 0,
    maxWidth: "48%",
    marginBottom: 12,
  },
  cardFill: {
    flex: 1,
  },
  columnWrapper: {
    justifyContent: "space-between",
    marginBottom: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing[4],
    paddingTop: 24,
    paddingBottom: spacing[10],
  },
  skeletonContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingTop: 8,
  },
  skeletonItem: {
    width: "48%",
    marginBottom: 8,
  },
  menuButton: {
    padding: 4,
    marginRight: 4,
  },
  menuDropdown: {
    position: "absolute",
    top: 48,
    right: 16,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    zIndex: 100,
    overflow: "hidden",
  },
  menuDropdownLight: {
    backgroundColor: "#F6F6F6",
    borderColor: "#E7E7E7",
  },
  menuDropdownDark: {
    backgroundColor: "#091B21",
    borderColor: "#333333",
    shadowColor: "#FFFFFF",
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 4,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  menuIconSlot: {
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  menuLabel: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  menuDeleteLabel: {
    color: "#EF4444",
  },
});
