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

const VIEW_W = 400;
const VIEW_H = 520;

const LAND_FILL = "var(--background)";
const LAND_STROKE =
  "color-mix(in oklch, var(--foreground) 28%, var(--background))";
const TARGET_FILL =
  "color-mix(in oklch, var(--primary) 16%, var(--background))";
const TARGET_STROKE = "var(--primary)";

const geography = world as never;

function mercatorY(lat: number) {
  const clamped = Math.max(-85, Math.min(85, lat));
  const phi = (clamped * Math.PI) / 180;
  return Math.log(Math.tan(Math.PI / 4 + phi / 2));
}

function projectionFor(country: Country) {
  if (country.iso2 === "AQ") {
    return {
      projection: "geoAzimuthalEqualArea" as const,
      projectionConfig: {
        rotate: [0, 90] as [number, number],
        scale: 250,
        center: [0, 0] as [number, number],
      },
    };
  }

  const [west, south, east, north] = country.bbox;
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

function gestureCenter(country: Country): [number, number] {
  if (country.iso2 === "AQ") return [0, -90];
  const [west, south, east, north] = country.bbox;
  return [(west + east) / 2, (south + north) / 2];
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

function CountryMapInner({ country }: { country: Country }) {
  const frame = useMemo(() => projectionFor(country), [country]);
  const numeric = COUNTRY_NUMERIC[country.iso2];
  const center = gestureCenter(country);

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
          key={country.iso2}
          center={center}
          zoom={1}
          minZoom={0.4}
          maxZoom={8}
          filterZoomEvent={allowMapGesture}
        >
          <Geographies geography={geography}>
            {({ geographies }) => {
              const ordered = [...geographies].sort((a, b) => {
                const aTarget = String(a.id ?? "").padStart(3, "0") === numeric;
                const bTarget = String(b.id ?? "").padStart(3, "0") === numeric;
                return Number(aTarget) - Number(bTarget);
              });

              return ordered.map((geo) => {
                const target =
                  String(geo.id ?? "").padStart(3, "0") === numeric;
                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    tabIndex={-1}
                    fill={target ? TARGET_FILL : LAND_FILL}
                    stroke={target ? TARGET_STROKE : LAND_STROKE}
                    strokeWidth={target ? 1.25 : 0.6}
                    strokeLinejoin="round"
                    style={{ outline: "none", touchAction: "none" }}
                  />
                );
              });
            }}
          </Geographies>
        </ZoomableGroup>
      </ComposableMap>
    </div>
  );
}

export const CountryMap = memo(
  CountryMapInner,
  (previous, next) => previous.country.iso2 === next.country.iso2,
);
