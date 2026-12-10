"use client";

import { memo, useMemo } from "react";
import {
  ComposableMap,
  Geographies,
  Geography,
  ZoomableGroup,
} from "react-simple-maps";
import world from "world-atlas/countries-50m.json";
import type { Country } from "./countries";
import { COUNTRY_NUMERIC } from "./country-numeric";
import { kosovo } from "./kosovo";

const VIEW_W = 400;
const VIEW_H = 520;

const LAND_FILL = "var(--background)";
// Strong enough to read on light and dark themes. Shared borders are drawn
// once, on top of the fills, so a neighbor cannot cover half the stroke.
const LAND_STROKE =
  "color-mix(in oklch, var(--foreground) 62%, var(--background))";
const TARGET_FILL =
  "color-mix(in oklch, var(--primary) 16%, var(--background))";
const TARGET_STROKE = "var(--primary)";
const FOUND_STROKE =
  "color-mix(in oklch, var(--primary) 45%, var(--foreground))";
const LAND_STROKE_WIDTH = 1.35;
const FOUND_STROKE_WIDTH = 2;
const TARGET_STROKE_WIDTH = 2.75;

const geography = world as never;

function mercatorY(lat: number) {
  const clamped = Math.max(-85, Math.min(85, lat));
  const phi = (clamped * Math.PI) / 180;
  return Math.log(Math.tan(Math.PI / 4 + phi / 2));
}

function projectionForBox(bbox: Country["bbox"], polar: boolean) {
  if (polar) {
    return {
      projection: "geoAzimuthalEqualArea" as const,
      projectionConfig: {
        rotate: [0, 90] as [number, number],
        scale: 250,
        center: [0, 0] as [number, number],
      },
    };
  }

  const [west, south, east, north] = bbox;
  const lonSpan = Math.max(east - west, 0.8);
  const latSpan = Math.max(mercatorY(north) - mercatorY(south), 0.012);
  const scale = Math.min(
    (VIEW_W * 0.72) / (lonSpan * (Math.PI / 180)),
    (VIEW_H * 0.72) / latSpan,
  );

  return {
    projection: "geoMercator" as const,
    projectionConfig: {
      center: [(west + east) / 2, (south + north) / 2] as [number, number],
      scale,
    },
  };
}

function projectionFor(country: Country) {
  return projectionForBox(country.bbox, country.iso2 === "AQ");
}

function fullMapZoom(frame: ReturnType<typeof projectionForBox>) {
  const { scale } = frame.projectionConfig;
  if (frame.projection === "geoAzimuthalEqualArea") {
    return Math.min(1, (Math.min(VIEW_W, VIEW_H) * 0.92) / (scale * 4));
  }
  const [centerLon = 0, centerLat = 0] = frame.projectionConfig.center ?? [];
  const yLimit = mercatorY(85);
  const yCenter = mercatorY(centerLat);
  const farthest = Math.max(yLimit - yCenter, yLimit + yCenter) * scale;
  const fitWidth = VIEW_W / (scale * 2 * Math.PI);
  const fitHeight = VIEW_H / (farthest * 2);
  const wrapped = ((((centerLon + 180) % 360) + 360) % 360) - 180;
  const fromDateLine = (180 - Math.abs(wrapped)) / 180;
  // Shapes near the date line draw past the usual world width.
  const factor = 0.46 + 0.42 * fromDateLine;
  return Math.min(1, fitWidth, fitHeight) * factor;
}

function overviewBox(pool: readonly Country[]): Country["bbox"] {
  if (pool.length === 0) return [-180, -55, 180, 75];
  let west = 180;
  let south = 90;
  let east = -180;
  let north = -90;
  for (const country of pool) {
    const [boxWest, boxSouth, boxEast, boxNorth] = country.bbox;
    west = Math.min(west, boxWest);
    south = Math.min(south, boxSouth);
    east = Math.max(east, boxEast);
    north = Math.max(north, boxNorth);
  }
  if (east - west > 160 || north - south > 110) {
    return [-180, -55, 180, 75];
  }
  const padLon = Math.max((east - west) * 0.08, 1);
  const padLat = Math.max((north - south) * 0.08, 1);
  return [
    Math.max(-180, west - padLon),
    Math.max(-85, south - padLat),
    Math.min(180, east + padLon),
    Math.min(85, north + padLat),
  ];
}

function gestureCenter(country: Country): [number, number] {
  if (country.iso2 === "AQ") return [0, -90];
  const [west, south, east, north] = country.bbox;
  return [(west + east) / 2, (south + north) / 2];
}

function sameIds(left: readonly string[], right: readonly string[]) {
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
}

function MapLine({
  d,
  stroke,
  strokeWidth,
}: {
  d: string;
  stroke: string;
  strokeWidth: number;
}) {
  return (
    <path
      d={d}
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
      vectorEffect="non-scaling-stroke"
      style={{ pointerEvents: "none" }}
    />
  );
}

function allowMapGesture(event: Event) {
  // Trackpad pinch is a wheel event with ctrlKey. Touch pinch uses touch events.
  if (
    event.type === "wheel" ||
    event.type === "touchstart" ||
    event.type === "touchmove" ||
    event.type === "dblclick"
  ) {
    return true;
  }
  return !(event as MouseEvent).button;
}

function CountryMapInner({
  focus,
  highlighted,
  pool,
}: {
  focus: Country | null;
  highlighted: readonly string[];
  pool: readonly Country[];
}) {
  const bounds = useMemo(() => overviewBox(pool), [pool]);
  const frame = useMemo(
    () =>
      focus
        ? projectionFor(focus)
        : projectionForBox(bounds, pool.length === 1 && pool[0]?.iso2 === "AQ"),
    [bounds, focus, pool],
  );
  const highlightedIds = useMemo(() => {
    const ids = new Set<string>();
    for (const iso2 of highlighted) {
      const numeric = COUNTRY_NUMERIC[iso2];
      if (numeric) ids.add(numeric);
    }
    return ids;
  }, [highlighted]);
  const focusNumeric = focus ? COUNTRY_NUMERIC[focus.iso2] : undefined;
  const minZoom = fullMapZoom(frame);
  const center: [number, number] = focus
    ? gestureCenter(focus)
    : [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2];

  return (
    <div className="country-quiz-map h-full min-h-0 w-full overflow-hidden bg-muted/40">
      <style>{`
        .country-quiz-map,
        .country-quiz-map * {
          touch-action: none;
        }
      `}</style>
      <ComposableMap
        width={VIEW_W}
        height={VIEW_H}
        projection={frame.projection}
        projectionConfig={frame.projectionConfig}
        className="h-full w-full"
        aria-label="Outline map of the country. Drag to move, pinch to zoom."
      >
        <ZoomableGroup
          key={focus?.iso2 ?? "overview"}
          center={center}
          zoom={1}
          minZoom={minZoom}
          maxZoom={8}
          filterZoomEvent={allowMapGesture}
        >
          <Geographies geography={geography}>
            {({ geographies, borders, outline }) => {
              const ordered = [...geographies].sort((a, b) => {
                const aId = String(a.id ?? "").padStart(3, "0");
                const bId = String(b.id ?? "").padStart(3, "0");
                const rank = (id: string) => {
                  if (id === focusNumeric) return 2;
                  if (highlightedIds.has(id)) return 1;
                  return 0;
                };
                return rank(aId) - rank(bId);
              });
              const marked = ordered.filter((geo) => {
                const id = String(geo.id ?? "").padStart(3, "0");
                return id === focusNumeric || highlightedIds.has(id);
              });

              return (
                <>
                  {ordered.map((geo) => {
                    const id = String(geo.id ?? "").padStart(3, "0");
                    const found = highlightedIds.has(id);
                    return (
                      <Geography
                        key={geo.rsmKey}
                        geography={geo}
                        tabIndex={-1}
                        fill={found ? TARGET_FILL : LAND_FILL}
                        stroke="none"
                        style={{
                          outline: "none",
                          pointerEvents: "none",
                          touchAction: "none",
                        }}
                      />
                    );
                  })}
                  {outline?.svgPath ? (
                    <MapLine
                      d={outline.svgPath}
                      stroke={LAND_STROKE}
                      strokeWidth={LAND_STROKE_WIDTH}
                    />
                  ) : null}
                  {borders?.svgPath ? (
                    <MapLine
                      d={borders.svgPath}
                      stroke={LAND_STROKE}
                      strokeWidth={LAND_STROKE_WIDTH}
                    />
                  ) : null}
                  {marked.map((geo) => {
                    const id = String(geo.id ?? "").padStart(3, "0");
                    const latest = id === focusNumeric;
                    return (
                      <Geography
                        key={`${geo.rsmKey}-stroke`}
                        geography={geo}
                        tabIndex={-1}
                        fill="none"
                        stroke={latest ? TARGET_STROKE : FOUND_STROKE}
                        strokeWidth={
                          latest ? TARGET_STROKE_WIDTH : FOUND_STROKE_WIDTH
                        }
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                        style={{
                          outline: "none",
                          pointerEvents: "none",
                          touchAction: "none",
                        }}
                      />
                    );
                  })}
                </>
              );
            }}
          </Geographies>
          <Geographies geography={kosovo}>
            {({ geographies: shapes }) =>
              shapes.map((geo) => {
                const id = String(geo.id ?? "").padStart(3, "0");
                const found = highlightedIds.has(id);
                const latest = id === focusNumeric;
                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    tabIndex={-1}
                    fill={found ? TARGET_FILL : LAND_FILL}
                    stroke={
                      latest
                        ? TARGET_STROKE
                        : found
                          ? FOUND_STROKE
                          : LAND_STROKE
                    }
                    strokeWidth={
                      latest
                        ? TARGET_STROKE_WIDTH
                        : found
                          ? FOUND_STROKE_WIDTH
                          : LAND_STROKE_WIDTH
                    }
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    style={{
                      outline: "none",
                      pointerEvents: "none",
                      touchAction: "none",
                    }}
                  />
                );
              })
            }
          </Geographies>
        </ZoomableGroup>
      </ComposableMap>
    </div>
  );
}

export const CountryMap = memo(
  CountryMapInner,
  (previous, next) =>
    previous.focus?.iso2 === next.focus?.iso2 &&
    previous.pool === next.pool &&
    sameIds(previous.highlighted, next.highlighted),
);
