"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { useEffect, useMemo, useRef, useState } from "react";
import { Navigation, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MapLinkParams, MapPoint, MapPointType } from "@/lib/contracts";
import {
  ACCEPTS_SHORT,
  MAP_POINT_TYPES,
  TYPE_COLOURS,
  TYPE_LABELS,
  acceptsLabels,
  directionsUrl,
  subtypeLabel,
} from "@/lib/map-labels";
import { SINGAPORE_CENTRE, distanceKm } from "@/lib/towns";
import { cn } from "@/lib/utils";

// The map screen (C2) and links from the chat (C3).
// Loads every point once, then filters in the browser: the layer toggles,
// ?types=, ?accepts= and, with ?lat=&lng=, the nearest matching point.

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function popupHtml(p: MapPoint, nearest: boolean): string {
  const takes = acceptsLabels(p);
  const verb = p.type === "repair_shop" ? "Fixes" : "Takes";
  return `
    <div style="min-width:200px;max-width:260px">
      ${nearest ? '<div style="font-size:11px;font-weight:600;color:#16a34a">NEAREST TO YOU</div>' : ""}
      <div style="font-weight:600;font-size:14px">${esc(p.name)}</div>
      <div style="font-size:12px;color:#555">${esc(subtypeLabel(p))}</div>
      ${p.address ? `<div style="font-size:12px;margin-top:4px">${esc(p.address)}</div>` : ""}
      ${p.distanceKm != null ? `<div style="font-size:12px;color:#555">${p.distanceKm.toFixed(1)} km away</div>` : ""}
      ${
        takes.length
          ? `<div style="font-size:12px;margin-top:6px"><strong>${verb}:</strong> ${esc(takes.join("; "))}</div>`
          : ""
      }
      <div style="margin-top:8px;display:flex;gap:12px;font-size:13px">
        <a href="${directionsUrl(p)}" target="_blank" rel="noopener noreferrer">Directions</a>
        ${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Website</a>` : ""}
      </div>
    </div>`;
}

export function RecyclingMap({ initial }: { initial: MapLinkParams }) {
  const [points, setPoints] = useState<MapPoint[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visible, setVisible] = useState<Set<MapPointType>>(
    () => new Set(initial.types ?? MAP_POINT_TYPES),
  );
  const [accepts, setAccepts] = useState(initial.accepts);
  const [leaflet, setLeaflet] = useState<{ L: typeof Leaflet; map: Leaflet.Map } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<Leaflet.LayerGroup | null>(null);
  const nearestMarkerRef = useRef<Leaflet.CircleMarker | null>(null);
  const fittedRef = useRef(false);

  const location = useMemo(
    () =>
      initial.lat != null && initial.lng != null ? { lat: initial.lat, lng: initial.lng } : null,
    [initial.lat, initial.lng],
  );

  // Load the points once.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/map-points")
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as
          | { points?: MapPoint[]; error?: string }
          | null;
        if (!res.ok || !data?.points) throw new Error(data?.error ?? "Couldn't load the map points.");
        if (!cancelled) setPoints(data.points);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load the map points.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Create the Leaflet map once. Leaflet needs `window`, so it's imported here.
  useEffect(() => {
    let map: Leaflet.Map | null = null;
    let cancelled = false;
    import("leaflet").then((mod) => {
      const L = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as typeof Leaflet);
      if (cancelled || !containerRef.current) return;
      const centre = location ?? SINGAPORE_CENTRE;
      map = L.map(containerRef.current, {
        center: [centre.lat, centre.lng],
        zoom: location ? 14 : 12,
        minZoom: 11,
        maxBounds: [
          [1.15, 103.55],
          [1.5, 104.1],
        ],
        preferCanvas: true,
      });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · Data: NEA',
      }).addTo(map);
      markersRef.current = L.layerGroup().addTo(map);
      if (location) {
        L.circleMarker([location.lat, location.lng], {
          radius: 8,
          color: "#ffffff",
          weight: 3,
          fillColor: "#111827",
          fillOpacity: 1,
        })
          .bindTooltip("You are here")
          .addTo(map);
      }
      setLeaflet({ L, map });
    });
    return () => {
      cancelled = true;
      map?.remove();
      markersRef.current = null;
    };
  }, [location]);

  const filtered = useMemo(() => {
    if (!points) return [];
    return points
      .filter((p) => visible.has(p.type) && (!accepts || p.accepts.includes(accepts)))
      .map((p) =>
        location ? { ...p, distanceKm: Math.round(distanceKm(location, p) * 100) / 100 } : p,
      );
  }, [points, visible, accepts, location]);

  const nearest = useMemo(() => {
    if (!location || filtered.length === 0) return null;
    return filtered.reduce((best, p) => ((p.distanceKm ?? 0) < (best.distanceKm ?? 0) ? p : best));
  }, [filtered, location]);

  // Draw the markers whenever the filters change.
  useEffect(() => {
    const layer = markersRef.current;
    if (!leaflet || !layer) return;
    const { L, map } = leaflet;
    layer.clearLayers();
    nearestMarkerRef.current = null;

    for (const p of filtered) {
      if (p.id === nearest?.id) continue;
      L.circleMarker([p.lat, p.lng], {
        radius: 6,
        color: "#ffffff",
        weight: 1.5,
        fillColor: TYPE_COLOURS[p.type],
        fillOpacity: 0.9,
      })
        .bindPopup(popupHtml(p, false))
        .addTo(layer);
    }
    if (nearest) {
      nearestMarkerRef.current = L.circleMarker([nearest.lat, nearest.lng], {
        radius: 12,
        color: "#111827",
        weight: 3,
        fillColor: TYPE_COLOURS[nearest.type],
        fillOpacity: 1,
      })
        .bindPopup(popupHtml(nearest, true))
        .addTo(layer);
    }

    // First time there's data: frame the user and the nearest point.
    if (!fittedRef.current && points) {
      fittedRef.current = true;
      if (location && nearest) {
        map.fitBounds(
          [
            [location.lat, location.lng],
            [nearest.lat, nearest.lng],
          ],
          { padding: [60, 60], maxZoom: 16 },
        );
        nearestMarkerRef.current?.openPopup();
      }
    }
  }, [leaflet, filtered, nearest, location, points]);

  function toggle(type: MapPointType) {
    setVisible((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }

  function showNearest() {
    if (!leaflet || !nearest) return;
    leaflet.map.flyTo([nearest.lat, nearest.lng], 16);
    nearestMarkerRef.current?.openPopup();
  }

  const counts = useMemo(() => {
    const c: Record<MapPointType, number> = { alba_bin: 0, recycler: 0, repair_shop: 0 };
    for (const p of points ?? []) if (!accepts || p.accepts.includes(accepts)) c[p.type] += 1;
    return c;
  }, [points, accepts]);

  return (
    <div className="flex flex-1 flex-col">
      <div className="space-y-3 border-b bg-background px-4 py-4 md:px-6">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Map layers">
          {MAP_POINT_TYPES.map((type) => {
            const on = visible.has(type);
            return (
              <button
                key={type}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(type)}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-all",
                  on
                    ? "bg-background font-medium shadow-xs hover:border-accent-foreground/25"
                    : "border-transparent bg-muted text-muted-foreground opacity-70 hover:opacity-100",
                )}
              >
                <span
                  className="size-3 rounded-full"
                  style={{ backgroundColor: TYPE_COLOURS[type] }}
                  aria-hidden
                />
                {TYPE_LABELS[type]}
                {points && <span className="text-xs text-muted-foreground">{counts[type]}</span>}
              </button>
            );
          })}
        </div>

        {accepts && (
          <div className="flex items-center gap-2 text-sm">
            <span>
              Showing places that take <strong>{ACCEPTS_SHORT[accepts]}</strong>
            </span>
            <button
              type="button"
              onClick={() => setAccepts(undefined)}
              className="flex cursor-pointer items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground hover:bg-accent-foreground hover:text-white"
            >
              <X className="size-3" /> Show everything
            </button>
          </div>
        )}

        {nearest && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-xs">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-wide text-primary uppercase">Nearest</p>
              <button type="button" onClick={showNearest} className="cursor-pointer text-left font-semibold hover:text-link">
                {nearest.name}
              </button>
              <p className="text-xs text-muted-foreground">
                {subtypeLabel(nearest)} · {nearest.distanceKm?.toFixed(1)} km away
              </p>
            </div>
            <Button asChild size="sm" className="rounded-full px-3.5">
              <a href={directionsUrl(nearest)} target="_blank" rel="noopener noreferrer">
                <Navigation className="size-4" /> Directions
              </a>
            </Button>
          </div>
        )}

        {location && points && !nearest && (
          <p className="text-sm text-muted-foreground">No matching places on the layers you picked.</p>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
        {!points && !error && <p className="text-sm text-muted-foreground">Loading map points…</p>}
      </div>

      {/* isolate keeps Leaflet's z-indexes under the sticky header and tab bar. */}
      <div
        ref={containerRef}
        className="isolate min-h-[60vh] w-full flex-1"
        aria-label="Map of recycling points and repair shops"
      />
    </div>
  );
}
