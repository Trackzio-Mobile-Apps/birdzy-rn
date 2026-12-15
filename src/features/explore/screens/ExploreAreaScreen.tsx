import { useShallow } from "zustand/react/shallow";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  type ViewToken,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ExploreStackParamList } from "../../../navigation/types";
import type { ExploreArchetypeCard } from "../services/explore.api.types";
import { Text, NavBackIcon, Icon } from "../../../atoms";
import { useTheme } from "../../../hooks/useTheme";
import {
  ExploreResultCard,
  EXPLORE_LIST_WINDOW,
} from "../components/ExploreResultList";
import { useExploreStore } from "../explore.store";
import { cardsForMapSelection } from "../exploreSelection";
import { useExploreBack } from "../useExploreBack";
import { EXPLORE_COPY } from "../content/explore.strings";
import {
  prefetchCatalogueCardSounds,
  useCatalogueCardSound,
} from "../../catalogue/hooks/useCatalogueCardSound";
import { prefetchExplorePhotos } from "../services/exploreImages";

const SPACER = { spacer: true } as const;

/** Every bird in the map selection, with name search (View all from expanded map). */
export const ExploreAreaScreen: React.FC = () => {
  const theme = useTheme();
  const navigation =
    useNavigation<
      NativeStackNavigationProp<ExploreStackParamList, "ExploreArea">
    >();
  const { birdsLifeIds } =
    useRoute<RouteProp<ExploreStackParamList, "ExploreArea">>().params;
  const { data, isLoading, isLoadingMore } = useExploreStore(
    useShallow((state) => ({
      data: state.data,
      isLoading: state.isLoading,
      isLoadingMore: state.isLoadingMore,
    }))
  );
  useExploreBack(
    () => navigation.goBack(),
    () => undefined,
    false
  );
  const { playingId, toggleSound } = useCatalogueCardSound();
  const [query, setQuery] = useState("");
  const area = useMemo(
    () => cardsForMapSelection(data, new Set(birdsLifeIds)),
    [data, birdsLifeIds]
  );
  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return area;
    return area.filter(
      (card) =>
        card.scientificName.toLowerCase().includes(needle) ||
        !!card.commonName?.toLowerCase().includes(needle)
    );
  }, [area, query]);
  const gridItems = useMemo<(ExploreArchetypeCard | typeof SPACER)[]>(
    () => (results.length % 2 ? [...results, SPACER] : results),
    [results]
  );
  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const visible = viewableItems.flatMap((token) => {
        const item = token.item as ExploreArchetypeCard | typeof SPACER;
        return item && !("spacer" in item) ? [item] : [];
      });
      if (!visible.length) return;
      prefetchExplorePhotos(
        visible.map((card) => card.defaultImageUrl || card.imageUrls?.[0])
      );
      prefetchCatalogueCardSounds(visible, 8);
    }
  ).current;
  const openBird = useCallback(
    (birdId: string) => {
      navigation.navigate("BirdDetails", {
        birdId,
        source: "explore",
      });
    },
    [navigation]
  );
  const renderItem = useCallback(
    ({ item }: { item: ExploreArchetypeCard | typeof SPACER }) =>
      "spacer" in item ? (
        <View style={styles.spacer} />
      ) : (
        <ExploreResultCard
          item={item}
          onPress={openBird}
          soundPlaying={playingId === item.archetypeId}
          onSoundPress={() =>
            void toggleSound(item.archetypeId, item.soundUrls)
          }
        />
      ),
    [openBird, playingId, toggleSound]
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      edges={["top", "bottom"]}
    >
      <View style={styles.header}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={EXPLORE_COPY.back}
          onPress={() => navigation.goBack()}
          hitSlop={8}
        >
          <NavBackIcon color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text
          variant="title"
          size="medium"
          weight="semibold"
          numberOfLines={1}
          style={styles.headerTitle}
        >
          Birds in This Area ({results.length})
        </Text>
      </View>
      <View style={styles.searchRow}>
        <View
          style={[
            styles.search,
            {
              backgroundColor: theme.colors.surfacePrimary,
              borderColor: theme.colors.border0,
            },
          ]}
        >
          <Icon name="search" size={20} color={theme.colors.textTertiary} />
          <TextInput
            accessibilityLabel={EXPLORE_COPY.searchResults}
            value={query}
            onChangeText={setQuery}
            placeholder="Find birds by name..."
            placeholderTextColor={theme.colors.textTertiary}
            returnKeyType="search"
            autoCorrect={false}
            style={[styles.input, { color: theme.colors.textPrimary }]}
          />
          {query.length > 0 ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={EXPLORE_COPY.clearSearch}
              hitSlop={8}
              onPress={() => setQuery("")}
            >
              <Icon name="x" size={18} color={theme.colors.textTertiary} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
      <FlatList
        data={gridItems}
        extraData={playingId}
        onViewableItemsChanged={onViewableItemsChanged}
        keyExtractor={(item) =>
          "spacer" in item ? "spacer" : item.archetypeId
        }
        numColumns={2}
        columnWrapperStyle={styles.columns}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        {...EXPLORE_LIST_WINDOW}
        renderItem={renderItem}
        ListEmptyComponent={
          isLoading || isLoadingMore ? (
            <ActivityIndicator
              accessibilityLabel={EXPLORE_COPY.loadingBirds}
              color={theme.colors.primary}
            />
          ) : (
            <Text color="textSecondary" style={styles.message}>
              {query.trim()
                ? "No birds match your search."
                : "No birds found in this area."}
            </Text>
          )
        }
        ListFooterComponent={
          isLoadingMore && results.length ? (
            <ActivityIndicator
              accessibilityLabel={EXPLORE_COPY.moreBirds}
              style={styles.footer}
              color={theme.colors.primary}
            />
          ) : null
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerTitle: { flex: 1 },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  search: {
    flex: 1,
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 24,
  },
  input: { flex: 1, paddingVertical: 0, fontSize: 14 },
  content: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 24,
    flexGrow: 1,
  },
  columns: { gap: 12, marginBottom: 12 },
  spacer: { flex: 1 },
  message: { padding: 16, textAlign: "center" },
  footer: { paddingVertical: 16 },
});
