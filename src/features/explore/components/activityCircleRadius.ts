/**
 * Zoom at which the designed pixel radii match the activity area on the ground.
 * This is also the zoom the camera uses when it opens on a chosen location.
 */
export const ACTIVITY_CIRCLE_REFERENCE_ZOOM = 12;

type Expression = readonly unknown[];

/**
 * Pixel radius at `zoom` for a circle whose designed size is `designedPixels`
 * at {@link ACTIVITY_CIRCLE_REFERENCE_ZOOM}.
 *
 * Below that zoom the radius follows the map scale, and never drops below
 * 3 dp. At and above it the radius stays at the designed size.
 */
export function activityCirclePixels(
  designedPixels: number,
  zoom: number
): number {
  if (zoom >= ACTIVITY_CIRCLE_REFERENCE_ZOOM) return designedPixels;
  return Math.max(
    3,
    designedPixels * 2 ** (zoom - ACTIVITY_CIRCLE_REFERENCE_ZOOM)
  );
}

/**
 * Mapbox paint expression for {@link activityCirclePixels}.
 * `["zoom"]` has to be the input of this top-level interpolate. The 3 dp
 * floor is a stop on that interpolate.
 * `designedPixels` may itself be an expression, such as a step on point count.
 */
export function activityCircleRadius(
  designedPixels: number | Expression
): unknown[] {
  const atZoom = (zoom: number) =>
    typeof designedPixels === "number"
      ? activityCirclePixels(designedPixels, zoom)
      : [
          "max",
          3,
          ["*", designedPixels, 2 ** (zoom - ACTIVITY_CIRCLE_REFERENCE_ZOOM)],
        ];
  return [
    "interpolate",
    ["exponential", 2],
    ["zoom"],
    ...Array.from({ length: ACTIVITY_CIRCLE_REFERENCE_ZOOM + 1 }, (_, zoom) => [
      zoom,
      atZoom(zoom),
    ]).flat(),
  ];
}
