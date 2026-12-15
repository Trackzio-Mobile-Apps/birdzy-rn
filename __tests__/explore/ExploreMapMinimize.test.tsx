import React from "react";
import TestRenderer, { act } from "react-test-renderer";

const mockNativeLeaves = jest.fn();
jest.mock("@/constants/env", () => ({ MAPBOX_ACCESS_TOKEN: "pk.test" }));
jest.mock("@rnmapbox/maps", () => {
  const { View } = jest.requireActual("react-native");
  const ReactActual = jest.requireActual("react");
  const Passthrough = ({ children }: { children?: React.ReactNode }) =>
    ReactActual.createElement(View, null, children);
  const Camera = ReactActual.forwardRef(() => null);
  const ShapeSource = ReactActual.forwardRef(
    (props: { children?: React.ReactNode }, ref: unknown) => {
      ReactActual.useImperativeHandle(ref, () => ({
        getClusterLeaves: mockNativeLeaves,
      }));
      return ReactActual.createElement(View, props, props.children);
    }
  );
  return {
    __esModule: true,
    default: {
      setAccessToken: jest.fn(),
      StyleURL: { Dark: "d", Street: "s" },
    },
    MapView: Passthrough,
    Camera,
    ShapeSource,
    CircleLayer: () => null,
    FillLayer: () => null,
    LineLayer: () => null,
    SymbolLayer: () => null,
    PointAnnotation: Passthrough,
    MarkerView: Passthrough,
  };
});
jest.mock("../../src/features/explore/assets", () => {
  const Svg = () => null;
  return new Proxy({}, { get: () => Svg });
});
jest.mock("react-native-safe-area-context", () => {
  const { View } = jest.requireActual("react-native");
  return { SafeAreaView: View };
});
jest.mock("../../src/hooks/useTheme", () => ({
  useTheme: () => ({
    mode: "light",
    colors: {
      surfacePrimary: "#fff",
      border0: "#e7e7e7",
      background: "#fff",
      textPrimary: "#111",
      primary: "#725481",
    },
  }),
  useIsDark: () => false,
}));
jest.mock("../../src/atoms", () => {
  const { Text } = jest.requireActual("react-native");
  return { Text, Icon: () => null };
});

import { ShapeSource, SymbolLayer, CircleLayer } from "@rnmapbox/maps";
import { Modal, TouchableOpacity } from "react-native";
import { ExploreMapView } from "../../src/features/explore/components/ExploreMapView.nativeMap";
import { activityCircleRadius } from "../../src/features/explore/components/activityCircleRadius";
import { EXPLORE_COPY } from "../../src/features/explore/content/explore.strings";

const button = (root: TestRenderer.ReactTestInstance, label: string) =>
  root.findAll(
    (node) =>
      node.type === TouchableOpacity && node.props.accessibilityLabel === label
  );

test("expanded map shows a minimize chip under the target that closes it", async () => {
  let renderer!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = TestRenderer.create(<ExploreMapView center={[1, 2]} />);
  });
  const root = renderer.root;
  expect(button(root, EXPLORE_COPY.minimizeMap)).toHaveLength(0);

  await act(async () => button(root, EXPLORE_COPY.expand)[0].props.onPress());
  expect(root.findByType(Modal).props.visible).toBe(true);

  // Target first, minimize directly below it in the same control column.
  const target = button(root, EXPLORE_COPY.recenter)[0];
  const labels = target
    .parent!.children.filter(
      (child): child is TestRenderer.ReactTestInstance =>
        typeof child !== "string" && child.type === TouchableOpacity
    )
    .map((child) => child.props.accessibilityLabel);
  expect(labels).toEqual([EXPLORE_COPY.recenter, EXPLORE_COPY.minimizeMap]);

  await act(async () =>
    button(root, EXPLORE_COPY.minimizeMap)[0].props.onPress()
  );
  expect(root.findByType(Modal).props.visible).toBe(false);
  expect(button(root, EXPLORE_COPY.expand)).toHaveLength(1);
  // The map load watchdog timer is cleared on unmount.
  await act(async () => renderer.unmount());
});

test("cluster selection streams unique BirdLife IDs without replacing source geography", async () => {
  const features = ["one", "two"].map((id) => ({
    type: "Feature",
    id,
    geometry: { type: "Point", coordinates: [1, 2] },
    properties: { id, birdsLifeId: "123" },
  }));
  const geoJSON = { type: "FeatureCollection", features } as never;
  const selected = jest.fn();
  let renderer!: TestRenderer.ReactTestRenderer;
  mockNativeLeaves.mockResolvedValue({ type: "FeatureCollection", features });
  await act(async () => {
    renderer = TestRenderer.create(
      <ExploreMapView
        center={[1, 2]}
        geoJSON={geoJSON}
        onSelectionChange={selected}
      />
    );
  });
  const source = () =>
    renderer.root
      .findAllByType(ShapeSource)
      .find((node) => node.props.id === "explore-sightings")!;
  await act(async () =>
    source().props.onPress({
      features: [
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [1, 2] },
          properties: { point_count: 2 },
        },
      ],
    })
  );
  expect(selected).toHaveBeenLastCalledWith(
    ["123"],
    expect.objectContaining({
      bounds: expect.any(Array),
      center: expect.any(Array),
    })
  );
  expect(geoJSON.features).toHaveLength(2);
  expect(source().props.shape.features).toEqual([]);
  await act(async () => renderer.unmount());
});

test("cluster labels show point counts and circles keep their ground size", async () => {
  let renderer!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = TestRenderer.create(<ExploreMapView center={[1, 2]} />);
  });
  const symbols = renderer.root.findAllByType(SymbolLayer);
  expect(
    symbols.find((node) => node.props.id === "explore-counts")!.props.style
  ).toMatchObject({
    textField: ["get", "point_count_abbreviated"],
    textFont: ["DIN Offc Pro Medium", "Arial Unicode MS Regular"],
    textColor: "#FFFFFF",
    textAllowOverlap: true,
    textIgnorePlacement: true,
  });
  expect(
    symbols.find((node) => node.props.id === "explore-point-counts")!.props
      .style
  ).toMatchObject({
    textField: "1",
    textColor: "#FFFFFF",
    textAllowOverlap: true,
  });
  const circles = renderer.root.findAllByType(CircleLayer);
  expect(
    circles.find((node) => node.props.id === "explore-points")!.props.style
      .circleRadius
  ).toEqual(activityCircleRadius(24));
  await act(async () => renderer.unmount());
});

test("V1 tapping the same cluster deselects and tab data replacement does not select children", async () => {
  let renderer!: TestRenderer.ReactTestRenderer;
  const selected = jest.fn();
  const point = {
    type: "Feature",
    id: "point-one",
    geometry: { type: "Point", coordinates: [1, 2] },
    properties: { birdsLifeId: "one" },
  };
  const map = { type: "FeatureCollection", features: [point] } as never;
  await act(async () => {
    renderer = TestRenderer.create(
      <ExploreMapView
        center={[1, 2]}
        geoJSON={map}
        onSelectionChange={selected}
      />
    );
  });
  const source = () => renderer.root.findByProps({ id: "explore-sightings" });
  await act(async () => source().props.onPress({ features: [point] }));
  expect(selected.mock.calls.at(-1)![0]).toEqual(["one"]);
  const calls = selected.mock.calls.length;
  await act(async () =>
    renderer.update(
      <ExploreMapView
        center={[1, 2]}
        geoJSON={{ type: "FeatureCollection", features: [] } as never}
        onSelectionChange={selected}
      />
    )
  );
  expect(selected).toHaveBeenCalledTimes(calls);
  await act(async () => source().props.onPress({ features: [point] }));
  expect(selected.mock.calls.at(-1)![0]).toBeNull();
  await act(async () => renderer.unmount());
});

test("a selected cluster drops its green sightings and draws only the purple area", async () => {
  const geoJSON = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        id: "leaf",
        geometry: { type: "Point", coordinates: [1, 2] },
        properties: { birdsLifeId: "bird-1" },
      },
    ],
  };
  mockNativeLeaves.mockResolvedValue(geoJSON);
  let renderer!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = TestRenderer.create(
      <ExploreMapView center={[1, 2]} geoJSON={geoJSON as never} />
    );
  });
  const source = () => renderer.root.findByProps({ id: "explore-sightings" });
  await act(async () =>
    source().props.onPress({
      features: [
        {
          type: "Feature",
          id: 7,
          geometry: { type: "Point", coordinates: [1, 2] },
          properties: { point_count: 4, cluster_id: 7, birdsLifeId: "bird-1" },
        },
      ],
    })
  );
  expect(source().props.shape.features).toEqual([]);
  expect(geoJSON.features).toHaveLength(1);
  expect(
    renderer.root.findByProps({ id: "explore-selection-fill" }).props.style
  ).toMatchObject({
    fillColor: "#725481",
    fillOpacity: 0.2,
  });
  expect(
    renderer.root.findByProps({ id: "explore-selection-line" }).props.style
  ).toMatchObject({ lineColor: "#785284", lineWidth: 1 });
  await act(async () =>
    renderer.root.findByProps({ id: "explore-selection" }).props.onPress()
  );
  expect(source().props.shape).toBe(geoJSON);
  await act(async () => renderer.unmount());
});

test("selection hides green points inside the area even when leaf ids do not match", async () => {
  const near = {
    type: "Feature",
    id: "near",
    geometry: { type: "Point", coordinates: [1, 2] },
    properties: { birdsLifeId: "near-bird" },
  };
  const far = {
    type: "Feature",
    id: "far",
    geometry: { type: "Point", coordinates: [10, 10] },
    properties: { birdsLifeId: "far-bird" },
  };
  const geoJSON = { type: "FeatureCollection", features: [near, far] };
  mockNativeLeaves.mockResolvedValue({
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [1, 2] },
        properties: { birdsLifeId: "near-bird" },
      },
    ],
  });
  let renderer!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = TestRenderer.create(
      <ExploreMapView center={[1, 2]} geoJSON={geoJSON as never} />
    );
  });
  const source = () => renderer.root.findByProps({ id: "explore-sightings" });
  await act(async () =>
    source().props.onPress({
      features: [
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [1, 2] },
          properties: { point_count: 3, cluster_id: 9 },
        },
      ],
    })
  );
  expect(source().props.shape.features).toEqual([far]);
  expect(
    renderer.root.findByProps({ id: "explore-selection-fill" }).props.style
      .fillOpacity
  ).toBe(0.2);
  await act(async () => renderer.unmount());
});
