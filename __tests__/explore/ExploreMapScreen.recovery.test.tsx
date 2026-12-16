jest.mock("../../src/features/explore/components/ExploreAreaCard", () => ({
  ExploreAreaCard: "AreaCard",
}));
import React from "react";
import TestRenderer, { act } from "react-test-renderer";
let mockFocused = true;
const mockNavigate = jest.fn();
const mockSearch = jest.fn();
const mockViewport = jest.fn();
const mockBeginSearch = jest.fn();
const mockLocation = {
  location: { latitude: 47.6, longitude: -122.3, label: "Seattle" },
  instant: true,
  focusSignal: 0,
  isLocating: false,
  error: "Location request timed out",
  systemUnavailable: false,
  selectLocation: jest.fn(),
  retryLocation: jest.fn(),
  locateMe: jest.fn(),
  isDeviceLocation: false,
  beginSearch: mockBeginSearch,
};
const mockState = {
  activeTab: "growingNow",
  searchedLocation: { lat: 47.6, lng: -122.3 },
  viewport: null,
  filters: {},
  data: [],
  geoJSON: { type: "FeatureCollection", features: [] },
  mapResetCount: 0,
  isMapDataLoading: false,
  mapDataError: null,
  retryMap: jest.fn(),
  tabs: null,
  pagination: null,
  paginationStalled: false,
  isLoading: false,
  isLoadingMore: false,
  hasSearched: true,
  error: null,
  searchLocation: mockSearch,
  setViewport: mockViewport,
  setTab: jest.fn(),
  applyFilters: jest.fn(),
  loadMore: jest.fn(),
  retry: jest.fn(),
  refresh: jest.fn(),
  setCacheScope: jest.fn(),
  reset: jest.fn(),
};
jest.mock("@react-navigation/native", () => ({
  useIsFocused: () => mockFocused,
  useRoute: () => ({ params: {} }),
  useNavigation: () => ({ goBack: jest.fn(), navigate: mockNavigate }),
}));
jest.mock("react-native-safe-area-context", () => ({
  SafeAreaView: "SafeAreaView",
}));
jest.mock("../../src/atoms", () => ({
  Text: "Text",
  NavBackIcon: "BackIcon",
  Icon: "Icon",
}));
jest.mock("../../src/hooks/useTheme", () => ({
  useIsDark: () => false,
  useTheme: () => ({ mode: "light", colors: {}, typography: { title: {} } }),
}));
jest.mock("../../src/features/auth/auth.store", () => ({
  useAuthStore: (selector: (value: unknown) => unknown) =>
    selector({ user: { id: "account" } }),
}));
jest.mock("../../src/features/explore/explore.store", () => ({
  useExploreStore: () => mockState,
}));
jest.mock("../../src/features/explore/useExploreLocation", () => ({
  useExploreLocation: jest.fn(() => mockLocation),
}));
jest.mock("../../src/features/explore/components/ExploreTabBar", () => ({
  ExploreTabBar: "TabBar",
}));
jest.mock("../../src/features/explore/components/ExploreMapView", () => ({
  ExploreMapView: "ExploreMap",
  LOCATION_ZOOM: 12,
}));
jest.mock(
  "../../src/features/explore/components/ExploreLocationSearchBar",
  () => ({ ExploreLocationSearchBar: "LocationSearch" })
);
jest.mock("../../src/features/explore/components/ExploreResultList", () => ({
  ExploreResultList: "ResultList",
}));
jest.mock("../../src/organisms/FilterModal/FilterModal", () => ({
  __esModule: true,
  default: "FilterModal",
}));
jest.mock("../../src/utils/prefetchImages", () => ({
  prefetchRemoteImages: jest.fn(),
}));
jest.mock("../../src/components/shared", () => ({ AppCard: "AppCard" }));
jest.mock("../../src/features/explore/components/ExploreFastPhoto", () => ({
  ExploreFastPhoto: "FastPhoto",
}));
jest.mock("../../src/hooks/usePopParentStackOnBack", () => ({
  usePopParentStackOnBack: jest.fn(),
}));
jest.mock("../../src/features/explore/services/explore.service", () => ({
  exploreService: {
    getExploreFilterOptions: jest.fn(async () => ({ birdSize: ["Small"] })),
  },
}));
import { ExploreMapScreen } from "../../src/features/explore/screens/ExploreMapScreen";
import { useExploreLocation } from "../../src/features/explore/useExploreLocation";
let tree: TestRenderer.ReactTestRenderer;
const errors = () => tree.root.findAllByProps({ accessibilityRole: "alert" });
beforeEach(async () => {
  jest.clearAllMocks();
  mockFocused = true;

  await act(async () => {
    tree = TestRenderer.create(<ExploreMapScreen />);
  });
});
afterEach(async () => {
  await act(async () => tree.unmount());
});
test("a failed lookup leaves the chosen place usable and reports recovery inline", () => {
  expect(errors()[0].props.children).toBe("Location request timed out");
  expect(
    tree.root.findByProps({ accessibilityLabel: "Open location settings" })
  ).toBeTruthy();
  expect(
    tree.root.findByType("LocationSearch" as never).props.onBeginEditing
  ).toBe(mockBeginSearch);
});
test("a filter sheet hides late location recovery", async () => {
  await act(async () =>
    tree.root.findByProps({ accessibilityLabel: "Map filters" }).props.onPress()
  );
  expect(tree.root.findByType("FilterModal" as never).props.visible).toBe(true);
  expect(errors()).toHaveLength(0);
});
test("a covered map cannot start another location query", async () => {
  mockFocused = false;
  await act(async () => tree.update(<ExploreMapScreen />));
  mockSearch.mockClear();
  expect(mockSearch).not.toHaveBeenCalled();
  expect(errors()).toHaveLength(0);
  expect(jest.mocked(useExploreLocation).mock.calls.at(-1)![1]).toBe(false);
});

test("late filter options cannot open a native sheet after navigation", async () => {
  const {
    exploreService,
  } = require("../../src/features/explore/services/explore.service");
  let resolve!: (value: Record<string, string[]>) => void;
  jest.mocked(exploreService.getExploreFilterOptions).mockReturnValueOnce(
    new Promise((yes) => {
      resolve = yes;
    })
  );
  let open!: Promise<void>;
  await act(async () => {
    open = tree.root
      .findByProps({ accessibilityLabel: "Map filters" })
      .props.onPress();
  });
  mockFocused = false;
  await act(async () => tree.update(<ExploreMapScreen />));
  await act(async () => {
    resolve({ birdSize: ["Small"] });
    await open;
  });
  expect(tree.root.findAllByType("FilterModal" as never)).toHaveLength(0);
});
