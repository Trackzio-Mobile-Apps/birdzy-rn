import {
  areaForCoordinates,
  circlePolygon,
  metresPerPixel,
  type ExploreSelectedArea,
} from "../exploreArea";
import { distanceKm } from "../services/exploreGeoJSON";
import { activityCircleRadius } from "./activityCircleRadius";
import { EXPLORE_COLORS } from "../content/explore.colors";
import { EXPLORE_COPY } from "../content/explore.strings";
import { ExploreMapPin } from "./ExploreMapPin";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Mapbox, {
  MapView,
  Camera,
  ShapeSource,
  CircleLayer,
  FillLayer,
  LineLayer,
  SymbolLayer,
  PointAnnotation,
  MarkerView,
  type MapState,
} from "@rnmapbox/maps";
type OnPressEvent = Parameters<
  NonNullable<React.ComponentProps<typeof ShapeSource>["onPress"]>
>[0];
import type { Feature, FeatureCollection, Polygon } from "geojson";
import { MAPBOX_ACCESS_TOKEN } from "@/constants/env";
import { Icon, Text } from "../../../atoms";
import { useTheme, useIsDark } from "../../../hooks/useTheme";
import {
  ExploreTargetIcon,
  ExploreTargetIconDark,
  ExploreArrowShrinkIcon,
  ExploreArrowShrinkIconDark,
  ExploreArrowExpandIconDark,
  ExplorePinIcon,
  ExplorePlusIconDark,
  ExploreMinusIconDark,
} from "../assets";
import {
  ExploreMapGeoJSON,
  EMPTY_EXPLORE_MAP,
} from "@/features/explore/services/explore.api.types";
import { isValidCoordinate } from "@/features/explore/utils/locationCoordinates";

if (MAPBOX_ACCESS_TOKEN) Mapbox.setAccessToken(MAPBOX_ACCESS_TOKEN);
const DEFAULT_CENTER: [number, number] = [78.9629, 20.5937];
const LOCATION_ZOOM = 12;
const MIN_ZOOM = 2;
const MAX_ZOOM = 18;
const CLUSTER_FILTER = ["has", "point_count"] as const;
const POINT_FILTER = ["!", ["has", "point_count"]] as const;
// Radius now reflects point_count so circle size is actually meaningful —
// previously every cluster (and every lone point) rendered at the same
// fixed 24px, which made it look like size encoded something about the
// birds inside when it didn't. Lone points (no point_count at all,
// via POINT_FILTER) stay at the smallest size below, visually confirming
// "just one" rather than looking identical to a real cluster.
// Count still changes the designed size. Those sizes are the ground area at the
// location zoom. Zooming out scales them down with the map, same as the purple
// selected polygon; a fixed pixel radius used to cover the city.
// Shared Explore disc sizes (Birdzy / Shroomzy / Plantzy): larger green
// activity discs for tap targets and count readability.
const CLUSTER_RADIUS_AT_LOCATION_ZOOM = [
  "step",
  ["get", "point_count"],
  36,
  5,
  48,
  20,
  60,
  50,
  72,
] as const;
const areaRadius = (designedPixels: number | readonly unknown[]) =>
  activityCircleRadius(designedPixels) as unknown as number;
const CLUSTER_CIRCLE = {
  circleRadius: areaRadius(CLUSTER_RADIUS_AT_LOCATION_ZOOM),
  circleColor: EXPLORE_COLORS.sightingsFill,
  circleOpacity: EXPLORE_COLORS.sightingsOpacity,
  circleStrokeWidth: 1,
  circleStrokeColor: EXPLORE_COLORS.sightingsStroke,
};
// Prefer Mapbox's abbreviated count (same as Shroomzy/Plantzy). DIN Offc Pro is
// present on streets-v11 / dark-v10; Arial Unicode is the fallback so labels are
// not dropped when a style is missing the primary face.
const COUNT_TEXT: NonNullable<
  React.ComponentProps<typeof SymbolLayer>["style"]
> = {
  textFont: ["DIN Offc Pro Medium", "Arial Unicode MS Regular"],
  textSize: 12,
  textColor: "#FFFFFF",
  textHaloColor: "#14532D",
  textHaloWidth: 1.25,
  textAllowOverlap: true,
  textIgnorePlacement: true,
  textPadding: 2,
};
const CLUSTER_TEXT = {
  ...COUNT_TEXT,
  textField: ["get", "point_count_abbreviated"] as unknown as string,
};
/** Unclustered sightings still show "1" so every green disc has a count. */
const POINT_COUNT_TEXT = {
  ...COUNT_TEXT,
  textField: "1",
};
const POINT_CIRCLE = {
  circleRadius: areaRadius(36),
  circleColor: EXPLORE_COLORS.sightingsFill,
  circleOpacity: EXPLORE_COLORS.sightingsOpacity,
  circleStrokeWidth: 1,
  circleStrokeColor: EXPLORE_COLORS.sightingsStroke,
};
/**
 * Selected-area highlight at the zoom of the tap, converted to metres once and
 * drawn as a polygon. Figma: fill rgba(114, 84, 129, 0.20), stroke #785284 1px.
 * Shared with Shroomzy / Plantzy; sized with the green ladder (not inflated by
 * cluster size beyond this fixed radius).
 */
const SELECTED_AREA_RADIUS_PX = 72;
const SELECTED_FILL = {
  fillColor: EXPLORE_COLORS.selectedFill,
  fillOpacity: EXPLORE_COLORS.selectedOpacity,
};
const SELECTED_FILL_DARK = {
  fillColor: EXPLORE_COLORS.selectedFillDark,
  fillOpacity: EXPLORE_COLORS.selectedOpacity,
};
const SELECTED_LINE = {
  lineColor: EXPLORE_COLORS.selectedStroke,
  lineWidth: 1,
};
const SELECTED_LINE_DARK = {
  lineColor: EXPLORE_COLORS.selectedStrokeDark,
  lineWidth: 1,
};

export type ExploreMapViewProps = {
  center?: [number, number];
  instant?: boolean;
  focusSignal?: number;
  geoJSON?: ExploreMapGeoJSON;
  /**
   * Photo per species (by BirdLife id). Selecting a lone bird shows its photo
   * as a pin inside the selected area.
   */
  pinImages?: Record<string, string>;
  /** BirdLife id of the focused species pin (purple chrome). */
  focusedPinId?: string | null;
  /** Tap a photo pin inside the selected area to focus that bird. */
  onPinPress?: (birdsLifeId: string) => void;
  onSelectionChange?: (
    archetypeIds: string[] | null,
    area?: ExploreSelectedArea
  ) => void;
  clearSelectionSignal?: number;
  /**
   * The embedded map's own search bar lives in ExploreMapScreen, overlaid
   * on top of this component from outside. The expanded full-screen Modal
   * below has no equivalent overlay from the parent, so it renders this
   * instead — same search bar instance, passed down so there's exactly one
   * EXPLORE_COPY.enterLocation control per visible map, matching the Figma expanded
   * frame.
   */
  headerOverlay?: React.ReactNode;
  onPresentationChange?: (expanded: boolean) => void;
  /**
   * "Birds in This Area" preview panel — only meaningful inside the
   * expanded full-screen Modal (the collapsed map's equivalent lives below
   * it in ExploreMapScreen already, via the full result list).
   */
  selectionOverlay?:
    | React.ReactNode
    | ((controls: {
        collapse: () => void;
        /** A cluster was tapped and its birds are still being collected. */
        pending: boolean;
      }) => React.ReactNode);
};

const featureKey = (id: unknown): string | number | null =>
  typeof id === "string" || typeof id === "number" ? id : null;

type SelectionDisc = {
  polygon: Polygon;
  center: [number, number];
  radiusMetres: number;
  count: number | null;
};

/** The drawn source omits a selected group's sightings; other clusters stay. */
const ExploreActivitySource = React.memo(function ExploreActivitySource({
  geoJSON,
  sourceRef,
  onPress,
}: {
  geoJSON: ExploreMapGeoJSON;
  sourceRef: React.RefObject<ShapeSource | null>;
  onPress: (event: OnPressEvent) => Promise<void>;
}) {
  return (
    <ShapeSource
      ref={sourceRef}
      id="explore-sightings"
      shape={geoJSON}
      cluster
      clusterRadius={50}
      clusterMaxZoomLevel={16}
      onPress={onPress}
    >
      <CircleLayer
        id="explore-clusters"
        filter={CLUSTER_FILTER}
        style={CLUSTER_CIRCLE}
      />
      <SymbolLayer
        id="explore-counts"
        filter={CLUSTER_FILTER}
        style={CLUSTER_TEXT}
      />
      <CircleLayer
        id="explore-points"
        filter={POINT_FILTER}
        style={POINT_CIRCLE}
      />
      <SymbolLayer
        id="explore-point-counts"
        filter={POINT_FILTER}
        style={POINT_COUNT_TEXT}
      />
    </ShapeSource>
  );
});

/** Camera commands are imperative; native gesture state is saved for controls and remounts. */
export const ExploreMapView: React.FC<ExploreMapViewProps> = ({
  center,
  instant,
  focusSignal = 0,
  geoJSON = EMPTY_EXPLORE_MAP,
  pinImages,
  focusedPinId,
  onPinPress,
  onSelectionChange,
  clearSelectionSignal,
  headerOverlay,
  selectionOverlay,
  onPresentationChange,
}) => {
  const theme = useTheme();
  const isDark = useIsDark();
  const camera = useRef<Camera>(null);
  const source = useRef<ShapeSource>(null);
  const savedCamera = useRef({
    centerCoordinate: center ?? DEFAULT_CENTER,
    zoomLevel: center ? LOCATION_ZOOM : 4.5,
    heading: 0,
    pitch: 0,
  });
  const [initialCamera, setInitialCamera] = useState(savedCamera.current);
  const [zoom, setZoom] = useState(savedCamera.current.zoomLevel);
  const [expanded, setExpanded] = useState(false);
  const [instance, setInstance] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    MAPBOX_ACCESS_TOKEN ? "loading" : "error"
  );
  const [highlight, setHighlight] = useState<SelectionDisc | null>(null);
  const [pending, setPending] = useState(false);
  const [excluded, setExcluded] = useState<Set<string | number>>(new Set());
  const [selectedPins, setSelectedPins] = useState<
    Array<{ birdsLifeId: string; coordinate: [number, number] }>
  >([]);
  const [panelHeight, setPanelHeight] = useState(0);
  const selectedKey = useRef<string | null>(null);
  const selectionGeneration = useRef(0);
  const selectionCallback = useRef(onSelectionChange);
  selectionCallback.current = onSelectionChange;

  const clearSelection = useCallback(() => {
    selectionGeneration.current++;
    selectedKey.current = null;
    setPending(false);
    setHighlight(null);
    setSelectedPins([]);
    setExcluded(new Set());
    selectionCallback.current?.(null);
  }, []);
  const moveCamera = useCallback(
    (coordinate: [number, number], nextZoom: number, duration: number) => {
      const bounded = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom));
      savedCamera.current = {
        ...savedCamera.current,
        centerCoordinate: coordinate,
        zoomLevel: bounded,
      };
      setZoom(bounded);
      camera.current?.setCamera({
        ...savedCamera.current,
        animationDuration: duration,
        animationMode: "easeTo",
      });
    },
    []
  );
  const lng = center?.[0];
  const lat = center?.[1];
  useEffect(() => {
    clearSelection();
    moveCamera(
      lng != null && lat != null ? [lng, lat] : DEFAULT_CENTER,
      lng != null ? LOCATION_ZOOM : 4.5,
      instant ? 0 : 800
    );
  }, [lng, lat, instant, focusSignal, moveCamera, clearSelection]);
  useEffect(() => {
    clearSelection();
  }, [clearSelectionSignal, clearSelection]);
  useEffect(
    () => () => {
      selectionGeneration.current++;
    },
    []
  );
  useEffect(() => {
    if (status !== "loading") return;
    const timer = setTimeout(() => setStatus("error"), 20000);
    return () => clearTimeout(timer);
  }, [status, instance, expanded]);

  const shape = useMemo(() => {
    if (!excluded.size && !highlight) return geoJSON;
    return {
      ...geoJSON,
      features: geoJSON.features.filter((feature) => {
        const id = featureKey(feature.id);
        if (id != null && excluded.has(id)) return false;
        if (!highlight || feature.geometry?.type !== "Point") return true;
        const [lng, lat] = feature.geometry.coordinates;
        return (
          distanceKm(
            { lat: highlight.center[1], lng: highlight.center[0] },
            lng,
            lat
          ) *
            1000 >
          highlight.radiusMetres
        );
      }),
    };
  }, [geoJSON, excluded, highlight]);
  const onActivityPress = useCallback(
    async (event: OnPressEvent) => {
      const feature = event.features[0];
      if (feature?.geometry.type !== "Point") return;
      const [longitude, latitude] = feature.geometry.coordinates;
      if (!isValidCoordinate(latitude, longitude)) return;
      const coordinate: [number, number] = [longitude, latitude];
      const count = feature.properties?.point_count;
      const key = JSON.stringify([
        feature.properties?.cluster_id ?? feature.id,
        coordinate,
        count,
      ]);
      if (selectedKey.current === key) {
        clearSelection();
        return;
      }
      selectedKey.current = key;
      const coordinates: number[][] = [];
      const generation = ++selectionGeneration.current;
      const tappedSource = source.current;
      // The panel opens at once and shows loading while the cluster is read.
      setPending(true);
      const ids = new Set<string>();
      const leafIds = new Set<string | number>();
      const speciesCoords = new Map<string, [number, number]>();
      const collect = (leaf: Feature) => {
        const leafId = featureKey(leaf.id);
        if (leafId != null) leafIds.add(leafId);
        const coords =
          leaf.geometry?.type === "Point" ? leaf.geometry.coordinates : null;
        if (coords && coords.length >= 2) {
          coordinates.push(coords);
        }
        const id = leaf.properties?.birdsLifeId;
        if (typeof id === "string" && id) {
          ids.add(id);
          if (coords && coords.length >= 2 && !speciesCoords.has(id)) {
            speciesCoords.set(id, [coords[0], coords[1]]);
          }
        }
      };
      try {
        if (typeof count === "number" && tappedSource) {
          // Bound each native bridge payload and abandon work as soon as the selection changes.
          for (let offset = 0; offset < count; offset += 200) {
            const page = (await tappedSource.getClusterLeaves(
              feature,
              Math.min(200, count - offset),
              offset
            )) as FeatureCollection;
            // Expanding remounts the native source; keep reading unless the selection changed.
            if (generation !== selectionGeneration.current) return;
            page.features.forEach(collect);
            if (!page.features.length) break;
          }
        }
        if (typeof count !== "number" || !tappedSource) collect(feature);
        if (generation !== selectionGeneration.current) return;
        const speciesIds = [...ids];
        // Fixed selected disc (shared 72); do not grow with the green cluster.
        const radiusMetres =
          SELECTED_AREA_RADIUS_PX *
          metresPerPixel(latitude, savedCamera.current.zoomLevel);
        setPending(false);
        // Count on every selection (unclustered sightings count as 1). Photo pin
        // for every species in the selection — not only single-species taps.
        setHighlight({
          polygon: circlePolygon(coordinate, radiusMetres),
          center: coordinate,
          radiusMetres,
          count: typeof count === "number" ? count : 1,
        });
        setExcluded(leafIds);
        setSelectedPins(
          speciesIds.map((birdsLifeId) => ({
            birdsLifeId,
            coordinate: speciesCoords.get(birdsLifeId) ?? coordinate,
          }))
        );
        selectionCallback.current?.(
          speciesIds.length ? speciesIds : null,
          areaForCoordinates(coordinates, coordinate)
        );
      } catch {
        if (generation !== selectionGeneration.current) return;
        // The tapped source was replaced (for example by expanding): drop only the pending key.
        if (tappedSource !== source.current) {
          selectedKey.current = null;
          setPending(false);
          return;
        }
        clearSelection();
      }
    },
    [clearSelection]
  );
  const saveCamera = (state: MapState) => {
    const coordinate = state.properties.center;
    if (!isValidCoordinate(coordinate[1], coordinate[0])) return;
    savedCamera.current = {
      centerCoordinate: [coordinate[0], coordinate[1]],
      zoomLevel: state.properties.zoom,
      heading: Number.isFinite(state.properties.heading)
        ? state.properties.heading
        : savedCamera.current.heading,
      pitch: Number.isFinite(state.properties.pitch)
        ? state.properties.pitch
        : savedCamera.current.pitch,
    };
  };
  const changePresentation = (value: boolean) => {
    // Expanding keeps an in-flight cluster read so its loading panel stays up.
    if (!value) {
      selectionGeneration.current++;
      setPending(false);
    }
    setInitialCamera(savedCamera.current);
    setStatus("loading");
    setExpanded(value);
    onPresentationChange?.(value);
  };
  const buttonStyle = [
    styles.button,
    {
      backgroundColor: theme.colors.surfacePrimary,
      borderColor: theme.colors.border0,
    },
  ];
  const content = (
    <>
      {MAPBOX_ACCESS_TOKEN ? (
        <MapView
          key={instance}
          style={styles.map}
          styleURL={isDark ? Mapbox.StyleURL.Dark : Mapbox.StyleURL.Street}
          // A rotated or tilted view makes the activity circles disagree with the
          // ground area they represent, so the map stays north-up and flat.
          rotateEnabled={false}
          pitchEnabled={false}
          // Figma has no scale bar (it sat under the +/− chips). Logo/attribution stay (Mapbox terms).
          scaleBarEnabled={false}
          onDidFinishLoadingMap={() => setStatus("ready")}
          onMapLoadingError={() => setStatus("error")}
          onCameraChanged={saveCamera}
          onMapIdle={(state) => {
            saveCamera(state);
            setZoom(state.properties.zoom);
            // The expanded map can finish idling before the load callback fires.
            if (expanded)
              setStatus((current) =>
                current === "loading" ? "ready" : current
              );
          }}
        >
          <Camera
            ref={camera}
            defaultSettings={initialCamera}
            minZoomLevel={MIN_ZOOM}
            maxZoomLevel={MAX_ZOOM}
          />
          <ExploreActivitySource
            geoJSON={shape}
            sourceRef={source}
            onPress={onActivityPress}
          />
          {highlight && (
            <ShapeSource
              id="explore-selection"
              shape={{
                type: "Feature",
                geometry: highlight.polygon,
                properties: {},
              }}
              onPress={() => clearSelection()}
            >
              <FillLayer
                id="explore-selection-fill"
                style={isDark ? SELECTED_FILL_DARK : SELECTED_FILL}
              />
              <LineLayer
                id="explore-selection-line"
                style={isDark ? SELECTED_LINE_DARK : SELECTED_LINE}
              />
            </ShapeSource>
          )}
          {highlight?.count != null && (
            <MarkerView
              coordinate={highlight.center}
              anchor={{ x: 0.5, y: 0.5 }}
              allowOverlap
            >
              <View pointerEvents="none">
                <Text allowFontScaling={false} style={styles.selectedCount}>
                  {highlight.count}
                </Text>
              </View>
            </MarkerView>
          )}
          {highlight &&
            selectedPins.map((pin) => (
              <MarkerView
                key={pin.birdsLifeId}
                coordinate={pin.coordinate}
                anchor={{ x: 0.5, y: 1 }}
                allowOverlap
              >
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Select bird on map"
                  accessibilityState={{
                    selected: focusedPinId === pin.birdsLifeId,
                  }}
                  activeOpacity={0.85}
                  hitSlop={8}
                  onPress={() => onPinPress?.(pin.birdsLifeId)}
                >
                  <ExploreMapPin
                    imageUrl={pinImages?.[pin.birdsLifeId]}
                    selected={
                      focusedPinId === pin.birdsLifeId ||
                      selectedPins.length === 1
                    }
                  />
                </TouchableOpacity>
              </MarkerView>
            ))}
          {center && (
            <PointAnnotation
              id="explore-location"
              coordinate={center}
              anchor={{ x: 0.5, y: 24 / 35 }}
            >
              <ExplorePinIcon width={24} height={35} />
            </PointAnnotation>
          )}
        </MapView>
      ) : null}
      {expanded && headerOverlay && (
        <View style={styles.expandedSearchOverlay}>{headerOverlay}</View>
      )}
      {status !== "ready" && (
        <View
          style={[styles.overlay, { backgroundColor: theme.colors.background }]}
          pointerEvents={status === "loading" ? "none" : "auto"}
        >
          {status === "loading" ? (
            <ActivityIndicator
              accessibilityLabel={EXPLORE_COPY.loadingMap}
              size="large"
              color={theme.colors.primary}
            />
          ) : (
            <>
              <Text accessibilityRole="alert">
                {MAPBOX_ACCESS_TOKEN
                  ? EXPLORE_COPY.mapFailed
                  : EXPLORE_COPY.mapUnavailable}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                style={!MAPBOX_ACCESS_TOKEN && styles.hidden}
                accessibilityLabel={EXPLORE_COPY.retryMap}
                onPress={() => {
                  selectionGeneration.current++;
                  setPending(false);
                  setInitialCamera(savedCamera.current);
                  setStatus("loading");
                  setInstance((value) => value + 1);
                }}
              >
                <Text color="primary">{EXPLORE_COPY.retry}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}
      {/* Rendered after the loading cover so the cluster panel stays above it while expanded. */}
      {expanded && (highlight || pending) && selectionOverlay && (
        <View
          onLayout={(event) => setPanelHeight(event.nativeEvent.layout.height)}
          style={styles.expandedSelectionOverlay}
          pointerEvents="box-none"
        >
          {typeof selectionOverlay === "function"
            ? selectionOverlay({
                collapse: () => changePresentation(false),
                pending,
              })
            : selectionOverlay}
        </View>
      )}
      <View
        style={[
          styles.zoomControls,
          // Expanded view overlays its own search bar at the top.
          expanded && styles.zoomControlsExpanded,
          !MAPBOX_ACCESS_TOKEN && styles.hidden,
        ]}
      >
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={EXPLORE_COPY.zoomIn}
          accessibilityState={{ disabled: zoom >= MAX_ZOOM }}
          disabled={zoom >= MAX_ZOOM}
          style={buttonStyle}
          onPress={() =>
            moveCamera(
              savedCamera.current.centerCoordinate,
              savedCamera.current.zoomLevel + 1,
              200
            )
          }
        >
          {isDark ? (
            <ExplorePlusIconDark width={20} height={20} />
          ) : (
            <Icon name="plus" size={20} color={theme.colors.textPrimary} />
          )}
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={EXPLORE_COPY.zoomOut}
          accessibilityState={{ disabled: zoom <= MIN_ZOOM }}
          disabled={zoom <= MIN_ZOOM}
          style={buttonStyle}
          onPress={() =>
            moveCamera(
              savedCamera.current.centerCoordinate,
              savedCamera.current.zoomLevel - 1,
              200
            )
          }
        >
          {isDark ? (
            <ExploreMinusIconDark width={20} height={20} />
          ) : (
            <Icon name="minus" size={20} color={theme.colors.textPrimary} />
          )}
        </TouchableOpacity>
      </View>
      <View
        style={[
          styles.bottomControls,
          !MAPBOX_ACCESS_TOKEN && styles.hidden,
          expanded && (highlight || pending) && selectionOverlay
            ? { bottom: panelHeight + 8 }
            : null,
        ]}
      >
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={EXPLORE_COPY.recenter}
          accessibilityState={{ disabled: !center }}
          disabled={!center}
          style={buttonStyle}
          onPress={() => {
            if (center) {
              clearSelection();
              moveCamera(center, LOCATION_ZOOM, 500);
            }
          }}
        >
          {isDark ? (
            <ExploreTargetIconDark width={18} height={18} />
          ) : (
            <ExploreTargetIcon width={18} height={18} />
          )}
        </TouchableOpacity>
        {expanded ? (
          // Figma 9376:269342: shrink chip under the target returns to the inline map.
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={EXPLORE_COPY.minimizeMap}
            style={buttonStyle}
            onPress={() => changePresentation(false)}
          >
            {isDark ? (
              <ExploreArrowShrinkIconDark width={20} height={20} />
            ) : (
              <ExploreArrowShrinkIcon width={20} height={20} />
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={EXPLORE_COPY.expand}
            style={buttonStyle}
            onPress={() => changePresentation(true)}
          >
            {isDark ? (
              <ExploreArrowExpandIconDark width={16} height={16} />
            ) : (
              <ExploreArrowShrinkIcon width={16} height={16} />
            )}
          </TouchableOpacity>
        )}
      </View>
    </>
  );
  return (
    <View style={styles.container}>
      {!expanded && content}
      <Modal
        visible={expanded}
        animationType="slide"
        onRequestClose={() => changePresentation(false)}
      >
        <SafeAreaView
          style={[
            styles.container,
            { backgroundColor: theme.colors.background },
          ]}
          edges={["top", "bottom"]}
        >
          <View style={styles.header}>
            <Text weight="semibold">{EXPLORE_COPY.title}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={EXPLORE_COPY.closeMap}
              onPress={() => changePresentation(false)}
              hitSlop={8}
            >
              <Icon name="x" size={24} color={theme.colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <View style={styles.map}>{expanded && content}</View>
        </SafeAreaView>
      </Modal>
    </View>
  );
};
const styles = StyleSheet.create({
  container: { flex: 1 },
  hidden: { display: "none" },
  map: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  // Figma 9376:267165: 32px chips, +/− 7 from top-left, locate/expand 7 from bottom-right.
  zoomControls: { position: "absolute", top: 7, left: 7, gap: 4 },
  zoomControlsExpanded: { top: 64, left: 8 },
  expandedSearchOverlay: { position: "absolute", top: 12, left: 8, right: 8 },
  expandedSelectionOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  bottomControls: { position: "absolute", bottom: 7, right: 7, gap: 4 },
  button: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedCount: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
    textShadowColor: "#3F2A48",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 2,
  },
  header: {
    height: 48,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
