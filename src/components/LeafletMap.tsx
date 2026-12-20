"use client";
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export type MapPoint = { id: string; lat: number; lng: number; color: string; label: string };

// Douala par défaut (siège Dokoti) quand aucune mission n'est géolocalisée
const DOUALA: [number, number] = [4.0511, 9.7679];

export default function LeafletMap({
  points,
  selectedId,
  onSelect,
}: {
  points: MapPoint[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.CircleMarker>>(new Map());
  const framedRef = useRef(false);

  // 1. Initialisation unique de la carte Leaflet
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: DOUALA,
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    mapRef.current = map;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      markersRef.current.clear();
      framedRef.current = false;
    };
  }, []);

  // 2. Synchronisation des marqueurs
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Supprimer les marqueurs obsolètes
    const currentIds = new Set(points.map((p) => p.id));
    for (const [id, marker] of markersRef.current.entries()) {
      if (!currentIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    }

    // Ajouter ou mettre à jour les marqueurs existants
    points.forEach((p) => {
      const isSel = p.id === selectedId;
      let marker = markersRef.current.get(p.id);

      if (!marker) {
        marker = L.circleMarker([p.lat, p.lng], {
          radius: isSel ? 15 : 11,
          color: "#ffffff",
          weight: isSel ? 4 : 2.5,
          fillColor: p.color,
          fillOpacity: 1,
        });
        marker.bindTooltip(p.label, { direction: "top", offset: [0, -10] });
        marker.on("click", () => onSelect(p.id));
        marker.addTo(map);
        markersRef.current.set(p.id, marker);
      } else {
        marker.setLatLng([p.lat, p.lng]);
        marker.setStyle({
          radius: isSel ? 15 : 11,
          color: "#ffffff",
          weight: isSel ? 4 : 2.5,
          fillColor: p.color,
          fillOpacity: 1,
        });
        marker.setTooltipContent(p.label);
      }
    });

    // Cadrage automatique initial sur les points
    if (!framedRef.current && points.length > 0) {
      framedRef.current = true;
      if (points.length === 1) {
        map.setView([points[0].lat, points[0].lng], 14);
      } else {
        const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
        map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 });
      }
    }
  }, [points, selectedId, onSelect]);

  // 3. Suivre la mission sélectionnée
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const selected = points.find((p) => p.id === selectedId);
    if (selected) {
      map.flyTo([selected.lat, selected.lng], Math.max(map.getZoom(), 14), { duration: 0.6 });
    }
  }, [selectedId, points]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      style={{ minHeight: "100%", width: "100%" }}
    />
  );
}
