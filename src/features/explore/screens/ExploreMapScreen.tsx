import {
  insideArea,
  areaLabel,
  type ExploreSelectedArea,
} from "../exploreArea";
import { EXPLORE_COLORS } from "../content/explore.colors";
import { countFilterValues } from "../utils/filteredNearbyResults";
import { mapFeaturesForTab } from "../services/exploreGeoJSON";
import { EXPLORE_COPY } from "../content/explore.strings";
import { useShallow } from "zustand/react/shallow";
import { FONTS } from "../../../common/typography";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useNavigation,
  useRoute,
  RouteProp,
  useIsFocused,
} from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ExploreStackParamList } from "../../../navigation/types";
import { Text, NavBackIcon, Icon } from "../../../atoms";
import { useTheme } from "../../../hooks/useTheme";
import { ExploreMapView } from "../components/ExploreMapView";
import { ExploreLocationSearchBar } from "../components/ExploreLocationSearchBar";

import { ExploreResultList } from "../components/ExploreResultList";
import { ExploreTabBar } from "../components/ExploreTabBar";
import FilterModal from "../../../organisms/FilterModal/FilterModal";

import { useAuthStore } from "../../auth/auth.store";
import { getAccountSessionVersion } from "../../../services/session/accountSession";
import {
  ExploreAreaCard,
  EXPLORE_AREA_CARD_WIDTH,
} from "../components/ExploreAreaCard";
import { useExploreStore } from "../explore.store";
import {
  cardsForMapSelection,
  selectionPanelLoading,
  selectionTabCounts,
  shouldMoveSelectionToOtherTab,
  shouldTopUpSelection,
} from "../exploreSelection";
import { useExploreLocation } from "../useExploreLocation";
import { exploreService } from "@/features/explore/services/explore.service";
import { reverseGeocodeAddress } from "../utils/geocodingApi";
import { usePopParentStackOnBack } from "../../../hooks/usePopParentStackOnBack";

/** Isolates Mapbox from parent re-renders when only search draft changes. */
const MemoExploreMapView = React.memo(ExploreMapView);

const AREA_CARD_STRIDE = EXPLORE_AREA_CARD_WIDTH + 12;

export const ExploreMapScreen: React.FC = () => {
  const theme = useTheme();
  const accountId = useAuthStore((state) => state.user?.id);
  const session = getAccountSessionVersion();
  // Dismiss ExploreStack on Android Back when this is the entry screen.
  usePopParentStackOnBack();
  const [mapExpanded, setMapExpanded] = useState(false);
  const [searchDraft, setSearchDraft] = useState("");
  const draft = useMemo(
    () => ({ value: searchDraft, setValue: setSearchDraft }),
    [searchDraft]
  );
  const isDark = theme.mode === "dark";
  const navigation =
    useNavigation<
      NativeStackNavigationProp<ExploreStackParamList, "ExploreMap">
    >();
  const route = useRoute<RouteProp<ExploreStackParamList, "ExploreMap">>();
  const isFocused = useIsFocused();
  const locationFlow = useExploreLocation(
    route.params?.initialLocation,
    isFocused
  );
  const {
    location,
    selectLocation,
    instant,
    isLocating,
    error: locationError,
    retryLocation,
    focusSignal,
  } = locationFlow;
  const requestDeviceLocation = useCallback(() => {
    setSearchDraft("");
    return retryLocation();
  }, [retryLocation]);
  const {
    activeTab,
    searchedLocation,
    filters,
    data,
    geoJSON,
    isMapDataLoading,
    mapDataError,
    retryMap,
    tabs,
    pagination,
    paginationStalled,
    isLoading,
    isLoadingMore,
    hasSearched,
    error,
    searchLocation,
    setTab,
    applyFilters,
    loadMore,
    retry,
    setCacheScope,
    reset,
  } = useExploreStore(
    useShallow((state) => ({
      activeTab: state.activeTab,
      searchedLocation: state.searchedLocation,
      filters: state.filters,
      data: state.data,
      geoJSON: state.geoJSON,
      isMapDataLoading: state.isMapDataLoading,
      mapDataError: state.mapDataError,
      retryMap: state.retryMap,
      tabs: state.tabs,
      pagination: state.pagination,
      paginationStalled: state.paginationStalled,
      isLoading: state.isLoading,
      isLoadingMore: state.isLoadingMore,
      hasSearched: state.hasSearched,
      error: state.error,
      searchLocation: state.searchLocation,
      setTab: state.setTab,
      applyFilters: state.applyFilters,
      loadMore: state.loadMore,
      retry: state.retry,
      setCacheScope: state.setCacheScope,
      reset: state.reset,
    }))
  );
  const [showFilters, setShowFilters] = useState(false);
  const [filterData, setFilterData] = useState<
    Record<string, string[]> | undefined
  >();
  const [filterLoading, setFilterLoading] = useState(false);
  const [filterError, setFilterError] = useState<string | null>(null);
  const focused = useRef(isFocused);
  focused.current = isFocused;
  useEffect(() => {
    if (!isFocused) setShowFilters(false);
  }, [isFocused]);
  const mounted = useRef(false);
  const [selectedBirdsLifeIds, setSelectedBirdsLifeIds] = useState<
    string[] | null
  >(null);
  /** Focused species pin inside a multi-bird selection (Figma 8717:61771). */
  const [focusedBirdLifeId, setFocusedBirdLifeId] = useState<string | null>(
    null
  );
  const [clearSignal, setClearSignal] = useState(0);
  const [selectedArea, setSelectedArea] = useState<ExploreSelectedArea | null>(
    null
  );
  const [selectedPlaceName, setSelectedPlaceName] = useState<string | null>(
    null
  );
  const handleSelection = useCallback(
    (ids: string[] | null, area?: ExploreSelectedArea) => {
      setSelectedBirdsLifeIds(ids);
      setFocusedBirdLifeId(null);
      setSelectedArea(area ?? null);
      if (!area) setSelectedPlaceName(null);
    },
    []
  );
  useEffect(() => {
    if (!selectedArea) {
      setSelectedPlaceName(null);
      return;
    }
    const [lng, lat] = selectedArea.center;
    let cancelled = false;
    void reverseGeocodeAddress(lat, lng).then((name) => {
      if (!cancelled) setSelectedPlaceName(name.trim() || null);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedArea]);
  const queryMatchesLocation =
    !!location &&
    searchedLocation?.lat === location.latitude &&
    searchedLocation?.lng === location.longitude;
  const selection = useMemo(
    () =>
      selectedBirdsLifeIds
        ? new Set(selectedBirdsLifeIds)
        : selectedArea
        ? new Set(
            geoJSON.features
              .filter((feature) =>
                insideArea(feature.geometry.coordinates, selectedArea)
              )
              .map((feature) => feature.properties.birdsLifeId)
          )
        : null,
    [geoJSON, selectedArea, selectedBirdsLifeIds]
  );
  const displayedData = useMemo(
    () => (!queryMatchesLocation ? [] : cardsForMapSelection(data, selection)),
    [data, selection, queryMatchesLocation]
  );
  const hasMore =
    !!pagination && !paginationStalled && data.length < pagination.totalCount;
  const groupCounts =
    selectedBirdsLifeIds && queryMatchesLocation
      ? selectionTabCounts({
          selectedCount: selectedBirdsLifeIds.length,
          matched: displayedData,
          complete: !hasMore && !isLoading && !isLoadingMore,
        })
      : null;
  // Spotted Now draws only in-season birds once the list has fully loaded.
  // Until then every bird stays, so the map never hides one from an incomplete list.
  const listComplete =
    hasSearched &&
    !isLoading &&
    !isLoadingMore &&
    !paginationStalled &&
    data.length > 0 &&
    data.length >= (pagination?.totalCount ?? 0);
  const spottedKey =
    activeTab !== "growingNow" || !listComplete
      ? null
      : data
          .filter((card) => card.isSpottedNow)
          .map((card) => card.birdsLifeId)
          .sort()
          .join("\n");
  const spottedIds = useMemo(
    () =>
      spottedKey == null
        ? null
        : new Set(spottedKey ? spottedKey.split("\n") : []),
    [spottedKey]
  );
  const activityGeoJSON = useMemo(
    () =>
      queryMatchesLocation && !isMapDataLoading
        ? mapFeaturesForTab(geoJSON, activeTab, spottedIds)
        : undefined,
    [queryMatchesLocation, isMapDataLoading, geoJSON, activeTab, spottedIds]
  );
  // While a group is selected its map stays put, so zooming or panning cannot
  // change the birds behind the open panel.
  const activityAtSelection = useRef(activityGeoJSON);
  if (!selectedBirdsLifeIds?.length)
    activityAtSelection.current = activityGeoJSON;
  const mapGeoJSON = selectedBirdsLifeIds?.length
    ? activityAtSelection.current
    : activityGeoJSON;
  // While a group is selected, keep loading the active tab until some of its
  // birds are on screen. The map stays the whole place; only these two tabs
  // show the group's cards.
  const autoLoaded = useRef({ selection: null as string[] | null, pages: 0 });
  const tabSwitched = useRef<string[] | null>(null);
  useEffect(() => {
    if (autoLoaded.current.selection !== selectedBirdsLifeIds)
      autoLoaded.current = { selection: selectedBirdsLifeIds, pages: 0 };
    if (
      !shouldTopUpSelection({
        selectedCount: selectedBirdsLifeIds?.length ?? 0,
        matchedCount: displayedData.length,
        hasMore,
        busy: isLoading || isLoadingMore || !queryMatchesLocation,
        failed: !!error,
        pagesLoaded: autoLoaded.current.pages,
      })
    )
      return;
    autoLoaded.current.pages += 1;
    void loadMore();
  }, [
    selectedBirdsLifeIds,
    displayedData.length,
    hasMore,
    isLoading,
    isLoadingMore,
    queryMatchesLocation,
    error,
    loadMore,
  ]);
  useEffect(() => {
    const otherTab = activeTab === "growingNow" ? "yearRound" : "growingNow";
    const otherTabCount =
      tabs == null
        ? null
        : otherTab === "growingNow"
          ? tabs.spottedNowCount
          : tabs.yearRoundCount;
    if (
      !shouldMoveSelectionToOtherTab({
        selectedCount: selectedBirdsLifeIds?.length ?? 0,
        matchedCount: displayedData.length,
        hasMore,
        busy: isLoading || isLoadingMore || !queryMatchesLocation,
        failed: !!error,
        pagesLoaded: autoLoaded.current.pages,
        alreadyMoved: tabSwitched.current === selectedBirdsLifeIds,
        otherTabCount,
      })
    )
      return;
    tabSwitched.current = selectedBirdsLifeIds;
    void setTab(otherTab);
  }, [
    selectedBirdsLifeIds,
    displayedData.length,
    hasMore,
    isLoading,
    isLoadingMore,
    queryMatchesLocation,
    error,
    activeTab,
    tabs,
    setTab,
  ]);
  const selectionTopUp = shouldTopUpSelection({
    selectedCount: selectedBirdsLifeIds?.length ?? 0,
    matchedCount: displayedData.length,
    hasMore,
    busy: isLoading || isLoadingMore || !queryMatchesLocation,
    failed: !!error,
    pagesLoaded: autoLoaded.current.pages,
  });
  const latitude = location?.latitude;
  const longitude = location?.longitude;
  const pinImages = useMemo(
    () =>
      queryMatchesLocation
        ? Object.fromEntries(
            data
              .filter(
                (card) =>
                  card.birdsLifeId &&
                  (card.defaultImageUrl || card.imageUrls?.[0])
              )
              .map((card) => [
                card.birdsLifeId,
                card.defaultImageUrl || card.imageUrls[0],
              ])
          )
        : undefined,
    [data, queryMatchesLocation]
  );
  const mapCenter = useMemo<[number, number] | undefined>(
    () =>
      latitude != null && longitude != null ? [longitude, latitude] : undefined,
    [latitude, longitude]
  );
  // Each entry owns its query lifecycle; leaving aborts queued and in-flight reads.
  useEffect(() => {
    setCacheScope(JSON.stringify([accountId ?? null, session]));
    reset(true);
    return () => reset(true);
  }, [reset, setCacheScope, accountId, session]);
  const initialTab = route.params?.initialTab;
  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab, setTab, accountId, session]);
  useEffect(() => {
    if (isFocused && latitude != null && longitude != null)
      void searchLocation({ lat: latitude, lng: longitude });
  }, [latitude, longitude, searchLocation, accountId, session, isFocused]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const openFilters = useCallback(async () => {
    if (filterLoading) return;
    if (filterData) {
      setShowFilters(true);
      return;
    }
    setFilterLoading(true);
    setFilterError(null);
    try {
      const scoped = await exploreService.getExploreFilterOptions();
      if (!mounted.current) return;
      setFilterData(scoped);
      if (focused.current) setShowFilters(true);
    } catch {
      if (mounted.current)
        setFilterError("Unable to load filter options. Tap Filters to retry.");
    } finally {
      if (mounted.current) setFilterLoading(false);
    }
  }, [filterLoading, filterData]);
  const getAreaCardLayout = useCallback(
    (_: unknown, index: number) => ({
      length: AREA_CARD_STRIDE,
      offset: AREA_CARD_STRIDE * index,
      index,
    }),
    []
  );
  const selectionOverlay = useCallback(
    ({
      collapse,
      pending,
    }: {
      collapse: () => void;
      pending: boolean;
    }) => {
      const loading = selectionPanelLoading({
        pending,
        hasSelection: !!selectedBirdsLifeIds,
        listUsable: queryMatchesLocation && !error,
        matchedCards: displayedData.length,
        fetching: isLoading || isLoadingMore,
        topUpPending: selectionTopUp,
      });
      const focusedBird =
        !loading && focusedBirdLifeId
          ? displayedData.find(
              (card) => card.birdsLifeId === focusedBirdLifeId
            ) ?? null
          : null;
      const singleBird =
        focusedBird ??
        (!loading && displayedData.length === 1 ? displayedData[0] : null);
      const openBird = (birdId: string) => {
        collapse();
        navigation.navigate("BirdDetails", {
          birdId,
          source: "explore",
        });
      };
      const clearSelection = () => {
        setFocusedBirdLifeId(null);
        setClearSignal((value) => value + 1);
      };
      const dismissFocused =
        focusedBird && displayedData.length > 1
          ? () => setFocusedBirdLifeId(null)
          : clearSelection;
      if (singleBird) {
        return (
          <View style={styles.selectionPanelSingle} pointerEvents="box-none">
            <ExploreAreaCard
              item={singleBird}
              onPress={openBird}
              onClose={dismissFocused}
            />
          </View>
        );
      }
      return (
        <View
          style={[
            styles.selectionPanel,
            { backgroundColor: theme.colors.surfacePrimary },
          ]}
        >
          <View style={styles.selectionPanelHeader}>
            <Text
              weight="semibold"
              style={styles.selectionPanelTitle}
              numberOfLines={1}
            >
              {loading
                ? EXPLORE_COPY.birdsInThisArea
                : `${EXPLORE_COPY.birdsInThisArea} (${displayedData.length})`}
            </Text>
            {!loading && displayedData.length > 0 ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="View all birds in this area"
                hitSlop={8}
                onPress={() => {
                  collapse();
                  if (selectedBirdsLifeIds) {
                    navigation.navigate("ExploreArea", {
                      birdsLifeIds: selectedBirdsLifeIds,
                    });
                  }
                }}
              >
                <Text
                  style={[
                    styles.selectionPanelViewAll,
                    { color: theme.colors.textPrimary },
                  ]}
                >
                  {EXPLORE_COPY.viewAll}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
          {loading ? (
            <ActivityIndicator
              accessibilityLabel="Loading birds in this area"
              color={theme.colors.primary}
              style={styles.selectionPanelLoading}
            />
          ) : (
            <FlatList
              data={displayedData}
              keyExtractor={(item) => item.archetypeId}
              horizontal
              initialNumToRender={3}
              maxToRenderPerBatch={3}
              windowSize={3}
              getItemLayout={getAreaCardLayout}
              showsHorizontalScrollIndicator={false}
              snapToInterval={AREA_CARD_STRIDE}
              decelerationRate="fast"
              contentContainerStyle={styles.selectionPanelList}
              renderItem={({ item }) => (
                <ExploreAreaCard item={item} onPress={openBird} />
              )}
            />
          )}
        </View>
      );
    },
    [
      selectedBirdsLifeIds,
      queryMatchesLocation,
      error,
      displayedData,
      isLoading,
      isLoadingMore,
      selectionTopUp,
      focusedBirdLifeId,
      navigation,
      theme.colors.surfacePrimary,
      theme.colors.textPrimary,
      theme.colors.primary,
      getAreaCardLayout,
    ]
  );
  const expandedSearchOverlay = useMemo(
    () =>
      mapExpanded ? (
        <ExploreLocationSearchBar
          active={isFocused && mapExpanded}
          onBeginEditing={locationFlow.beginSearch}
          draft={draft}
          locationLabel={location?.label}
          onSelectLocation={selectLocation}
          onUseCurrentLocation={requestDeviceLocation}
        />
      ) : null,
    [
      mapExpanded,
      isFocused,
      locationFlow.beginSearch,
      draft,
      location?.label,
      selectLocation,
      requestDeviceLocation,
    ]
  );
  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      edges={["top", "bottom"]}
    >
      {/* Figma Top Navigation Bar: 52 high, px12; back in p8 wrapper; title
          Title/18 Bold, left-aligned from x=60. */}
      <View style={styles.header}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={EXPLORE_COPY.back}
          onPress={() => navigation.goBack()}
          hitSlop={8}
          style={styles.headerBack}
        >
          <NavBackIcon color={theme.colors.textPrimary} size={24} />
        </TouchableOpacity>
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={[styles.headerTitle, { color: theme.colors.textPrimary }]}
        >
          {EXPLORE_COPY.title}
        </Text>
      </View>
      {/* Figma 9376:267165: search + filter row sits above the map (raised so the
          suggestion dropdown overlays the map card). */}
      <View style={styles.searchRow}>
        <View style={styles.container}>
          <ExploreLocationSearchBar
            active={isFocused && !mapExpanded}
            onBeginEditing={locationFlow.beginSearch}
            draft={draft}
            locationLabel={location?.label}
            onSelectLocation={selectLocation}
            onUseCurrentLocation={requestDeviceLocation}
          />
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={EXPLORE_COPY.mapFilters}
          accessibilityState={{ busy: filterLoading }}
          disabled={filterLoading}
          style={[
            styles.filterButton,
            {
              backgroundColor: theme.colors.surfacePrimary,
              borderColor: theme.colors.border0,
            },
          ]}
          onPress={() => openFilters()}
        >
          {filterLoading ? (
            <ActivityIndicator color={theme.colors.primary} />
          ) : (
            <Icon name="filter" size={24} color={theme.colors.textPrimary} />
          )}
        </TouchableOpacity>
      </View>
      <View
        style={[styles.mapContainer, { borderColor: theme.colors.border0 }]}
      >
        <MemoExploreMapView
          center={mapCenter}
          instant={instant}
          focusSignal={focusSignal}
          geoJSON={mapGeoJSON}
          pinImages={pinImages}
          focusedPinId={focusedBirdLifeId}
          onPinPress={setFocusedBirdLifeId}
          onSelectionChange={handleSelection}
          clearSelectionSignal={clearSignal}
          onPresentationChange={setMapExpanded}
          headerOverlay={expandedSearchOverlay}
          selectionOverlay={selectionOverlay}
        />
      </View>
      <View style={styles.legend}>
        {/* Figma: centred legend, 8 gaps, 6px dot separator, Body/14 Regular. */}
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.swatch, styles.activitySwatch]} />
            <Text
              allowFontScaling={false}
              style={[styles.legendLabel, { color: theme.colors.textPrimary }]}
            >
              {EXPLORE_COPY.activityAreas}
            </Text>
          </View>
          <View
            style={[
              styles.legendDot,
              { backgroundColor: theme.colors.textSecondary },
            ]}
          />
          <View style={styles.legendItem}>
            <View
              style={[
                styles.swatch,
                isDark ? styles.selectedSwatchDark : styles.selectedSwatch,
              ]}
            />
            <Text
              allowFontScaling={false}
              style={[styles.legendLabel, { color: theme.colors.textPrimary }]}
            >
              {EXPLORE_COPY.selectedArea}
            </Text>
          </View>
        </View>
        {location && (
          <View
            style={[
              styles.currentLocation,
              {
                backgroundColor: theme.colors.surfacePrimary,
                borderColor: theme.colors.border0,
              },
            ]}
          >
            {/* Figma: Body/14 Regular — label secondary, value primary right-aligned. */}
            <Text
              allowFontScaling={false}
              style={[
                styles.currentLocationText,
                { color: theme.colors.textSecondary },
              ]}
            >
              {EXPLORE_COPY.currentLocation}
            </Text>
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={[
                styles.currentLocationText,
                styles.currentLocationValue,
                { color: theme.colors.textPrimary },
              ]}
            >
              {areaLabel(selectedArea, location.label, selectedPlaceName)}
            </Text>
          </View>
        )}
        {queryMatchesLocation && isMapDataLoading && data.length === 0 && (
          <ActivityIndicator
            accessibilityLabel={EXPLORE_COPY.loadingActivity}
            color={theme.colors.primary}
          />
        )}
        {queryMatchesLocation && mapDataError && data.length === 0 && (
          <View style={styles.mapDataError}>
            <Text accessibilityRole="alert" color="error">
              {mapDataError}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={EXPLORE_COPY.retryMapActivity}
              onPress={() => retryMap()}
            >
              <Text color="primary">{EXPLORE_COPY.retryMapActivity}</Text>
            </TouchableOpacity>
          </View>
        )}
        {isFocused && !showFilters && locationError && (
          <View style={styles.mapDataError}>
            {location && (
              <Text accessibilityRole="alert" color="error">
                {locationError}
              </Text>
            )}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Open location settings"
              onPress={() =>
                void (
                  locationFlow.systemUnavailable && Platform.OS === "android"
                    ? Linking.sendIntent(
                        "android.settings.LOCATION_SOURCE_SETTINGS"
                      )
                    : Linking.openSettings()
                ).catch(() => {})
              }
            >
              <Text color="primary">Open location settings</Text>
            </TouchableOpacity>
            {location && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={EXPLORE_COPY.retryLocation}
                onPress={() => void requestDeviceLocation()}
              >
                <Text color="primary">{EXPLORE_COPY.retryLocation}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        {filterError && (
          <Text accessibilityRole="alert" color="error">
            {filterError}
          </Text>
        )}
      </View>
      {/* Figma has no scope note between the location card and the tabs. */}
      <ExploreTabBar
        activeTab={activeTab}
        horizontalMargin={20}
        counts={{
          growingNow: groupCounts
            ? groupCounts.spottedNowCount
            : tabs && queryMatchesLocation
              ? tabs.spottedNowCount
              : null,
          yearRound: groupCounts
            ? groupCounts.yearRoundCount
            : tabs && queryMatchesLocation
              ? tabs.yearRoundCount
              : null,
        }}
        spottedNowIsMinimum={!!groupCounts && !groupCounts.spottedNowExact}
        onSelect={(tab) => {
          void setTab(tab);
        }}
      />
      {selectedBirdsLifeIds && queryMatchesLocation && (
        <View style={styles.selection}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={EXPLORE_COPY.clearSelection}
            onPress={() => setClearSignal((value) => value + 1)}
            hitSlop={8}
          >
            <Text color="primary">{EXPLORE_COPY.clear}</Text>
          </TouchableOpacity>
        </View>
      )}
      <View style={styles.container}>
        {!location ? (
          <View style={styles.locationState}>
            {isLocating ? (
              <>
                <ActivityIndicator color={theme.colors.primary} />
                <Text>{EXPLORE_COPY.locating}</Text>
              </>
            ) : (
              <>
                <Text accessibilityRole="alert" color="textSecondary">
                  {locationError ?? EXPLORE_COPY.searchToExplore}
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={EXPLORE_COPY.retryLocation}
                  onPress={() => retryLocation()}
                >
                  <Text color="primary">{EXPLORE_COPY.retryLocation}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        ) : (
          <ExploreResultList
            data={displayedData}
            isLoading={
              isLoading ||
              !queryMatchesLocation ||
              (!!selectedArea && isMapDataLoading) ||
              (!!selectedBirdsLifeIds && (isLoadingMore || selectionTopUp))
            }
            isLoadingMore={isLoadingMore}
            hasSearched={hasSearched && queryMatchesLocation}
            error={queryMatchesLocation ? error : null}
            onRetry={retry}
            selectionActive={!!selectedBirdsLifeIds}
            hasMore={hasMore}
            filtered={Object.keys(filters).length > 0}
            onEndReached={loadMore}
            onCardPress={(id) =>
              navigation.navigate("BirdDetails", {
                birdId: id,
                source: "explore",
              })
            }
          />
        )}
      </View>
      {showFilters && filterData && (
        <FilterModal
          visible
          onClose={() => setShowFilters(false)}
          filterDataFromApi={filterData}
          defaultFilters={filters}
          onApplyFilters={(values, hasFilters) => {
            const next = hasFilters ? values : {};
            void applyFilters(next);
            setShowFilters(false);
            // Figma 8947:19104: applying filters opens the filtered Results list.
            if (countFilterValues(next) > 0 && location)
              navigation.navigate("ExploreFilterResults");
          }}
          comingFrom="global_collection"
        />
      )}
    </SafeAreaView>
  );
};
const styles = StyleSheet.create({
  container: { flex: 1 },
  activitySwatch: {
    backgroundColor: EXPLORE_COLORS.sightingsBackground,
    borderColor: EXPLORE_COLORS.sightingsStroke,
  },
  selectedSwatch: {
    backgroundColor: EXPLORE_COLORS.selectedBackground,
    borderColor: EXPLORE_COLORS.selectedStroke,
  },
  selectedSwatchDark: {
    backgroundColor: EXPLORE_COLORS.selectedBackgroundDark,
    borderColor: EXPLORE_COLORS.selectedStrokeDark,
  },
  header: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  headerBack: { padding: 8 },
  headerTitle: {
    position: "absolute",
    left: 60,
    right: 60,
    fontFamily: FONTS.bold,
    fontSize: 18,
    lineHeight: 24,
  },
  // Figma: content px20, pt8; search row gap 8; map 8 below, 2:1, r12, 1px Border-0.
  searchRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 8,
    zIndex: 10,
    elevation: 10,
  },
  mapContainer: {
    marginHorizontal: 20,
    marginTop: 8,
    aspectRatio: 2,
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  mapDataError: { gap: 4 },
  selectionPanel: {
    maxHeight: 220,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 8,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  selectionPanelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
  },
  selectionPanelLoading: { paddingVertical: 28 },
  selectionPanelTitle: { flex: 1 },
  selectionPanelViewAll: {
    flexShrink: 0,
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 17,
  },
  selectionPanelList: { paddingHorizontal: 16, gap: 12 },
  selectionPanelSingle: {
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  legendRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  legendLabel: { fontFamily: FONTS.regular, fontSize: 14, lineHeight: 20 },
  legendDot: { width: 6, height: 6, borderRadius: 3 },
  swatch: { width: 16, height: 16, borderRadius: 8, borderWidth: 1 },
  // Figma: legend 8 below the map; location card 8 below; 16 before the tabs.
  legend: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16, gap: 8 },
  currentLocation: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  currentLocationText: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  currentLocationValue: { flex: 1, textAlign: "right" },
  selection: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  locationState: {
    flex: 1,
    padding: 24,
    gap: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
