jest.mock("../../src/features/catalogue/hooks/useCatalogueCardSound", () => ({
  prefetchCatalogueCardSounds: jest.fn(),
  useCatalogueCardSound: () => ({ playingId: null, toggleSound: jest.fn() }),
}));
import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { FlatList } from "react-native";
const mockBack = jest.fn();
const mockNavigation = { goBack: mockBack, navigate: jest.fn() };
const mockCards = [
  {
    archetypeId: "a-one",
    birdsLifeId: "one",
    commonName: "Blue Tit",
    scientificName: "Avis one",
  },
  {
    archetypeId: "a-two",
    birdsLifeId: "two",
    commonName: "Great Tit",
    scientificName: "Avis two",
  },
];
const mockStore = {
  searchedLocation: { lat: 47.6, lng: -122.3 },
  filters: { habitat: ["Forest"] },
  geoJSON: {
    type: "FeatureCollection",
    features: [
      { properties: { birdsLifeId: "one" } },
      { properties: { birdsLifeId: "two" } },
    ],
  },
  isMapDataLoading: false,
  mapDataError: null,
  applyFilters: jest.fn(),
  retryMap: jest.fn(),
};
jest.mock("@react-navigation/native", () => ({
  useIsFocused: () => true,
  useNavigation: () => mockNavigation,
}));
jest.mock("react-native-safe-area-context", () => ({
  SafeAreaView: "SafeAreaView",
}));
jest.mock("../../src/atoms", () => ({ Text: "Text", NavBackIcon: "Back" }));
jest.mock("../../src/molecules", () => ({
  SearchBar: "SearchBar",
  FilterActionButton: "FilterButton",
}));
jest.mock("../../src/hooks/useTheme", () => ({
  useTheme: () => ({ colors: {} }),
}));
jest.mock("../../src/organisms/FilterModal/FilterModal", () => ({
  __esModule: true,
  default: "FilterModal",
}));
jest.mock("../../src/features/explore/explore.store", () => ({
  useExploreStore: (selector: (value: unknown) => unknown) =>
    selector(mockStore),
}));
jest.mock("../../src/features/explore/services/explore.service", () => ({
  exploreService: { getExploreFilterOptions: jest.fn(async () => ({})) },
}));
jest.mock("../../src/features/explore/hooks/useNearbyBirdsForFilters", () => ({
  useNearbyBirdsForFilters: () => ({
    cards: mockCards,
    complete: true,
    error: null,
    retry: jest.fn(),
  }),
}));
jest.mock("../../src/features/explore/components/ExploreFilterChips", () => ({
  ExploreFilterChips: "FilterChips",
}));
jest.mock("../../src/features/explore/components/ExploreResultList", () => ({
  ExploreResultCard: "ResultCard",
  EXPLORE_LIST_WINDOW: {},
}));
jest.mock("../../src/features/explore/components/ExploreEmptyState", () => ({
  ExploreEmptyState: "Empty",
}));
import { ExploreFilterResultsScreen } from "../../src/features/explore/screens/ExploreFilterResultsScreen";
let tree: TestRenderer.ReactTestRenderer;
beforeEach(async () => {
  await act(async () => {
    tree = TestRenderer.create(<ExploreFilterResultsScreen />);
  });
});
afterEach(async () => {
  await act(async () => tree.unmount());
});
test("Results uses visible name matches, with no stale fixed-count heading", async () => {
  expect(tree.root.findByType(FlatList).props.data).toHaveLength(2);
  await act(async () =>
    tree.root.findByType("SearchBar" as never).props.onChangeText("blue")
  );
  expect(tree.root.findByType(FlatList).props.data).toEqual([mockCards[0]]);
  const header = tree.root.findAllByProps({ accessibilityRole: "header" });
  expect(header[0].props.children).toBe("Results");
  await act(async () =>
    tree.root.findByType("SearchBar" as never).props.onChangeText("missing")
  );
  expect(tree.root.findByType(FlatList).props.data).toHaveLength(0);
  await act(async () =>
    tree.root.findByType("SearchBar" as never).props.onClear()
  );
  expect(tree.root.findByType(FlatList).props.data).toHaveLength(2);
});
