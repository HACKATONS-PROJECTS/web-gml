"use client";
import { tr } from "@/lib/i18n-core";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Loader2, Search } from "lucide-react";

const DEFAULT_CENTER: [number, number] = [4.0511, 9.7679]; // Douala

type GeocodeResult = { display_name: string; lat: string; lon: string };

// Marqueur HTML (pas d'images Leaflet à résoudre côté bundler) et déplaçable
const PIN_ICON = L.divIcon({
  className: "",
  html: `<div style="position:relative;width:36px;height:36px">
    <div style="position:absolute;inset:0;border-radius:9999px;background:rgba(78,160,220,.35);border:1.5px solid #2b66a6"></div>
    <div style="position:absolute;left:10px;top:10px;width:16px;height:16px;border-radius:9999px;background:#1d4c82;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.3)"></div>
  </div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

export default function LocationPickerMap({
  lat,
  lng,
  onChange,
  hint = tr("admin.location.cliquezCartePositionnerMission"),
  searchable = false,
  suggestedQuery,
}: {
  lat: number | null;
  lng: number | null;
  onChange: (lat: number, lng: number) => void;
  hint?: string;
  /** Affiche une recherche d'adresse (OpenStreetMap Nominatim) pour centrer la carte */
  searchable?: boolean;
  /** Requête utilisée si l'utilisateur lance la recherche sans rien saisir (ex. adresse du formulaire) */
  suggestedQuery?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchInfo, setSearchInfo] = useState("");

  const hasCoords = lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng);

  const emit = (latlng: L.LatLng) => {
    onChangeRef.current(Number(latlng.lat.toFixed(6)), Number(latlng.lng.toFixed(6)));
  };

  // 1. Initialisation unique de la carte
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter = hasCoords ? ([lat, lng] as [number, number]) : DEFAULT_CENTER;
    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: hasCoords ? 15 : 11,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    map.on("click", (e) => emit(e.latlng));

    mapRef.current = map;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // 2. Mise à jour du marqueur et centrage
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (hasCoords) {
      if (!markerRef.current) {
        const marker = L.marker([lat, lng], { icon: PIN_ICON, draggable: true, autoPan: true }).addTo(map);
        marker.on("dragend", () => emit(marker.getLatLng()));
        markerRef.current = marker;
      } else {
        markerRef.current.setLatLng([lat, lng]);
      }

      if (!map.getBounds().contains([lat, lng])) {
        map.flyTo([lat, lng], Math.max(map.getZoom(), 13), { duration: 0.4 });
      }
    } else if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
  }, [lat, lng, hasCoords]);

  const runSearch = async () => {
    const q = (query.trim() || suggestedQuery?.trim() || "").trim();
    if (!q) return;
    setSearching(true);
    setSearchError("");
    setSearchInfo("");
    setResults([]);
    try {
      // Les rues sont souvent absentes d'OSM : on élargit (rue → quartier → ville) tant que rien n'est trouvé
      const parts = q.split(",").map((p) => p.trim()).filter(Boolean);
      let data: GeocodeResult[] = [];
      let broadened = false;
      for (let i = 0; i < Math.max(parts.length - 1, 1) && data.length === 0; i++) {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=fr&q=${encodeURIComponent(parts.slice(i).join(", ") || q)}`,
          { headers: { Accept: "application/json" } }
        );
        if (!res.ok) throw new Error();
        data = (await res.json()) as GeocodeResult[];
        broadened = i > 0;
      }
      if (data.length === 0) setSearchError(tr("admin.location.aucunLieuTrouveEssayez"));
      else if (data.length === 1) pickResult(data[0]);
      else setResults(data);
      if (data.length > 0 && broadened) {
        setSearchInfo(tr("admin.location.adresseExacteIntrouvableZone"));
      }
    } catch {
      setSearchError(tr("admin.location.rechercheIndisponibleCliquezDirectement"));
    } finally {
      setSearching(false);
    }
  };

  const pickResult = (r: GeocodeResult) => {
    const rLat = Number(r.lat);
    const rLng = Number(r.lon);
    setResults([]);
    mapRef.current?.flyTo([rLat, rLng], 16, { duration: 0.5 });
    onChangeRef.current(Number(rLat.toFixed(6)), Number(rLng.toFixed(6)));
  };

  return (
    <div className="space-y-2">
      {searchable && (
        <div className="relative">
          <div className="flex gap-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                // Le composant est rendu dans un <form> : Entrée lance la recherche, pas la soumission
                if (e.key === "Enter") {
                  e.preventDefault();
                  runSearch();
                }
              }}
              placeholder={suggestedQuery?.trim() || tr("admin.location.rechercherAdresseQuartierVille")}
              className="field !py-1.5 text-xs min-w-0 flex-1"
            />
            <button
              type="button"
              onClick={runSearch}
              disabled={searching}
              className="btn-ghost !w-auto !py-1.5 shrink-0 text-xs"
            >
              {searching ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
              <span className="hidden sm:inline">{tr("admin.location.rechercher")}</span>
            </button>
          </div>
          {results.length > 0 && (
            <ul className="absolute left-0 right-0 top-full z-[500] mt-1 max-h-56 overflow-y-auto rounded-xl border border-line bg-white shadow-lg">
              {results.map((r) => (
                <li key={`${r.lat},${r.lon}`}>
                  <button
                    type="button"
                    onClick={() => pickResult(r)}
                    className="w-full px-3 py-2 text-left text-xs text-ink hover:bg-sand"
                  >
                    {r.display_name}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {searchError && <p className="mt-1 text-xs text-urgent">{searchError}</p>}
          {searchInfo && <p className="mt-1 text-xs text-soft">{searchInfo}</p>}
        </div>
      )}

      <div className="relative h-64 w-full overflow-hidden rounded-xl border border-line bg-sand sm:h-72">
        <div
          ref={containerRef}
          className="h-full w-full"
          style={{ minHeight: "100%", width: "100%" }}
        />
        <div className="pointer-events-none absolute left-14 right-2 top-2 z-[400] ml-auto w-fit rounded-md bg-white/90 px-2 py-1 text-xs font-medium text-ink shadow-sm backdrop-blur-xs">
          {hint}
        </div>
      </div>
    </div>
  );
}
