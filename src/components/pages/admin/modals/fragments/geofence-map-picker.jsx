"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import {
  Search,
  Layers,
  Maximize2,
  Check,
  ClipboardPaste,
  Loader2,
  AlertCircle,
} from "lucide-react";

// Dynamically load Leaflet assets on-demand
function loadLeaflet() {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") return reject(new Error("No window"));
    if (window.L) return resolve(window.L);

    // CSS
    if (!document.getElementById("leaflet-cdn-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-cdn-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    // JS
    const existingScript = document.getElementById("leaflet-cdn-js");
    if (!existingScript) {
      const script = document.createElement("script");
      script.id = "leaflet-cdn-js";
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.onload = () => {
        if (window.L) resolve(window.L);
        else reject(new Error("Leaflet loaded but window.L is undefined"));
      };
      script.onerror = (e) => reject(e);
      document.body.appendChild(script);
    } else {
      let attempts = 0;
      const interval = setInterval(() => {
        attempts++;
        if (window.L) {
          clearInterval(interval);
          resolve(window.L);
        } else if (attempts > 60) {
          clearInterval(interval);
          reject(new Error("Leaflet load timed out"));
        }
      }, 50);
    }
  });
}

export default function GeofenceMapPicker({
  latitude,
  longitude,
  radiusMeters = 50,
  onChangeLocation,
  officeName = "Office",
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const circleRef = useRef(null);
  const tileLayerRef = useRef(null);

  const [mapError, setMapError] = useState(null);
  const [layerType, setLayerType] = useState("street"); // "street" | "satellite"
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [smartPasteInput, setSmartPasteInput] = useState("");
  const [pasteFeedback, setPasteFeedback] = useState(null);

  const latNum = Number(latitude) || 28.6139;
  const lngNum = Number(longitude) || 77.2090;
  const radiusNum = Number(radiusMeters) || 50;

  // Initialize Map
  useEffect(() => {
    let isCancelled = false;

    loadLeaflet()
      .then((L) => {
        if (isCancelled || !mapContainerRef.current) return;

        // Cleanup existing instance if any
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        }

        const map = L.map(mapContainerRef.current, {
          center: [latNum, lngNum],
          zoom: 18,
          zoomControl: false,
        });

        // Add zoom control top-right
        L.control.zoom({ position: "topright" }).addTo(map);

        // Street layer default
        const streetTiles = L.tileLayer(
          "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
          {
            maxZoom: 20,
            attribution: "&copy; OpenStreetMap",
          }
        ).addTo(map);
        tileLayerRef.current = streetTiles;

        // Custom styled SVG pin
        const customIcon = L.divIcon({
          className: "custom-office-pin",
          html: `
            <div style="position: relative; width: 34px; height: 34px; transform: translate(-50%, -100%); display: flex; align-items: center; justify-content: center;">
              <div style="background: #ea580c; color: white; width: 32px; height: 32px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.35); border: 2.5px solid white;">
                <div style="transform: rotate(45deg); width: 10px; height: 10px; background: white; border-radius: 50%;"></div>
              </div>
            </div>
          `,
          iconSize: [34, 34],
          iconAnchor: [17, 34],
        });

        const marker = L.marker([latNum, lngNum], {
          draggable: true,
          icon: customIcon,
          title: "Drag to set exact office building/entrance",
        }).addTo(map);
        markerRef.current = marker;

        const circle = L.circle([latNum, lngNum], {
          radius: radiusNum,
          color: "#ea580c",
          weight: 2,
          opacity: 0.9,
          fillColor: "#ea580c",
          fillOpacity: 0.22,
          dashArray: "4, 6",
        }).addTo(map);
        circleRef.current = circle;

        // Marker drag handler
        marker.on("drag", (e) => {
          const pos = e.target.getLatLng();
          circle.setLatLng(pos);
        });

        marker.on("dragend", (e) => {
          const pos = e.target.getLatLng();
          if (onChangeLocation) {
            onChangeLocation({
              latitude: Number(pos.lat.toFixed(7)),
              longitude: Number(pos.lng.toFixed(7)),
            });
          }
        });

        // Click anywhere on map to move pin
        map.on("click", (e) => {
          const { lat, lng } = e.latlng;
          marker.setLatLng([lat, lng]);
          circle.setLatLng([lat, lng]);
          if (onChangeLocation) {
            onChangeLocation({
              latitude: Number(lat.toFixed(7)),
              longitude: Number(lng.toFixed(7)),
            });
          }
        });

        mapInstanceRef.current = map;
        setMapError(null);

        // Force resize recalculation in modals
        setTimeout(() => {
          if (mapInstanceRef.current) {
            mapInstanceRef.current.invalidateSize();
          }
        }, 200);
      })
      .catch((err) => {
        console.error("Leaflet load error:", err);
        if (!mapInstanceRef.current) {
          setMapError("Could not load interactive map tiles. You can still calibrate coordinates manually.");
        }
      });

    return () => {
      isCancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []); // Run once on mount

  // Sync external coordinates into map
  useEffect(() => {
    if (!mapInstanceRef.current || !markerRef.current || !circleRef.current) return;
    const currentMarkerPos = markerRef.current.getLatLng();
    if (
      Math.abs(currentMarkerPos.lat - latNum) > 0.000001 ||
      Math.abs(currentMarkerPos.lng - lngNum) > 0.000001
    ) {
      markerRef.current.setLatLng([latNum, lngNum]);
      circleRef.current.setLatLng([latNum, lngNum]);
      mapInstanceRef.current.panTo([latNum, lngNum]);
    }
  }, [latNum, lngNum]);

  // Sync radius into map circle
  useEffect(() => {
    if (!circleRef.current) return;
    circleRef.current.setRadius(radiusNum);
  }, [radiusNum]);

  // Toggle Street / Satellite layer
  const toggleLayer = useCallback(() => {
    if (!mapInstanceRef.current || !window.L) return;
    const map = mapInstanceRef.current;
    const L = window.L;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    if (layerType === "street") {
      // Switch to Esri World Imagery (high-resolution satellite)
      const sat = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        {
          maxZoom: 19,
          attribution: "Esri & USGS",
        }
      ).addTo(map);
      tileLayerRef.current = sat;
      setLayerType("satellite");
    } else {
      // Switch back to OpenStreetMap
      const street = L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          maxZoom: 20,
          attribution: "&copy; OpenStreetMap",
        }
      ).addTo(map);
      tileLayerRef.current = street;
      setLayerType("street");
    }
  }, [layerType]);

  // Recenter / Fit Circle in view
  const fitCircleInView = useCallback(() => {
    if (!mapInstanceRef.current || !circleRef.current) return;
    mapInstanceRef.current.fitBounds(circleRef.current.getBounds(), {
      padding: [40, 40],
      maxZoom: 19,
    });
  }, []);

  // Search Address / Place using OpenStreetMap Nominatim
  const handleSearchAddress = async (e) => {
    e?.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setPasteFeedback(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchQuery.trim()
        )}&limit=1`,
        { headers: { "Accept-Language": "en" } }
      );
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const found = data[0];
        const newLat = Number(parseFloat(found.lat).toFixed(7));
        const newLng = Number(parseFloat(found.lon).toFixed(7));

        if (mapInstanceRef.current && markerRef.current && circleRef.current) {
          markerRef.current.setLatLng([newLat, newLng]);
          circleRef.current.setLatLng([newLat, newLng]);
          mapInstanceRef.current.setView([newLat, newLng], 18);
        }

        if (onChangeLocation) {
          onChangeLocation({ latitude: newLat, longitude: newLng });
        }
        setPasteFeedback({
          success: true,
          message: `Found: ${found.display_name.split(",")[0]}`,
        });
      } else {
        setPasteFeedback({
          success: false,
          message: "Address not found. Try a nearby landmark or paste Google Maps link.",
        });
      }
    } catch (err) {
      console.warn("Search error:", err);
      setPasteFeedback({
        success: false,
        message: "Search timed out. Please enter coordinates or paste Google Maps link.",
      });
    } finally {
      setIsSearching(false);
    }
  };

  // Smart Coordinate / Google Maps Link Parser
  const handleSmartPaste = (rawInput) => {
    const text = (rawInput || smartPasteInput).trim();
    if (!text) return;

    // Pattern 1: Lat, Lng e.g. "28.535512, 77.391028" or "28.535512 77.391028"
    const coordMatch = text.match(/(-?\d+\.\d{3,})[,\s]+(-?\d+\.\d{3,})/);

    // Pattern 2: Google Maps URL formats
    const gmapQueryMatch = text.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
    const gmapAtMatch = text.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    const gmap3d4dMatch = text.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);

    const match = gmapQueryMatch || gmapAtMatch || gmap3d4dMatch || coordMatch;

    if (match) {
      const parsedLat = Number(parseFloat(match[1]).toFixed(7));
      const parsedLng = Number(parseFloat(match[2]).toFixed(7));

      if (
        !isNaN(parsedLat) &&
        !isNaN(parsedLng) &&
        parsedLat >= -90 &&
        parsedLat <= 90 &&
        parsedLng >= -180 &&
        parsedLng <= 180
      ) {
        if (mapInstanceRef.current && markerRef.current && circleRef.current) {
          markerRef.current.setLatLng([parsedLat, parsedLng]);
          circleRef.current.setLatLng([parsedLat, parsedLng]);
          mapInstanceRef.current.setView([parsedLat, parsedLng], 19);
        }

        if (onChangeLocation) {
          onChangeLocation({ latitude: parsedLat, longitude: parsedLng });
        }

        setPasteFeedback({
          success: true,
          message: `Centered on: ${parsedLat.toFixed(5)}, ${parsedLng.toFixed(5)}`,
        });
        setSmartPasteInput("");
        return;
      }
    }

    setPasteFeedback({
      success: false,
      message: "Could not parse coordinates. Format as '28.5355, 77.3910' or paste Google Maps link.",
    });
  };

  return (
    <div className="space-y-2.5">
      {/* Quick Search & Smart Paste Header */}
      <div className="space-y-1.5">
        <div className="flex gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleSearchAddress();
                }
              }}
              placeholder="Search office building, landmark or address..."
              className="w-full pl-8 pr-2.5 py-1.5 text-[11px] rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>
          <button
            type="button"
            onClick={handleSearchAddress}
            disabled={isSearching || !searchQuery.trim()}
            className="px-2.5 py-1.5 rounded-lg bg-primary text-white text-[11px] font-semibold flex items-center gap-1 hover:bg-primary/90 transition-colors disabled:opacity-40 cursor-pointer shadow-2xs shrink-0"
          >
            {isSearching ? <Loader2 className="size-3 animate-spin" /> : "Search"}
          </button>
        </div>

        {/* Smart Paste for Google Maps coordinates */}
        <div className="flex gap-1.5">
          <div className="relative flex-1 min-w-0">
            <ClipboardPaste className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <input
              type="text"
              value={smartPasteInput}
              onChange={(e) => {
                setSmartPasteInput(e.target.value);
                if (e.target.value.includes(",") || e.target.value.includes("google")) {
                  handleSmartPaste(e.target.value);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleSmartPaste();
                }
              }}
              placeholder="Paste Google Maps link or '28.5355, 77.3910'..."
              className="w-full pl-8 pr-2.5 py-1.5 text-[11px] rounded-lg border border-border/80 bg-background/80 font-mono focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>
          <button
            type="button"
            onClick={() => handleSmartPaste()}
            disabled={!smartPasteInput.trim()}
            className="px-2.5 py-1.5 rounded-lg border border-border bg-muted/50 hover:bg-muted text-foreground text-[11px] font-medium transition-colors disabled:opacity-30 cursor-pointer shrink-0"
            title="Parse coordinates"
          >
            Paste Pin
          </button>
        </div>

        {pasteFeedback && (
          <p
            className={`text-[10.5px] font-medium flex items-center gap-1 ${
              pasteFeedback.success ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
            }`}
          >
            {pasteFeedback.success ? <Check className="size-3" /> : <AlertCircle className="size-3" />}
            <span>{pasteFeedback.message}</span>
          </p>
        )}
      </div>

      {/* Map Container */}
      <div className="relative rounded-xl border border-border overflow-hidden bg-slate-100 dark:bg-zinc-900 shadow-inner">
        <div
          ref={mapContainerRef}
          className="w-full h-56 sm:h-64 z-0 cursor-crosshair"
          style={{ minHeight: "220px" }}
        />

        {mapError && (
          <div className="absolute inset-0 bg-background/90 p-4 flex flex-col items-center justify-center text-center text-xs space-y-2 z-10">
            <AlertCircle className="size-6 text-amber-500" />
            <p className="font-semibold text-foreground">{mapError}</p>
          </div>
        )}

        {/* Layer & Center Controls Overlay */}
        <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={toggleLayer}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-background/95 hover:bg-background text-foreground border border-border/80 shadow-md text-[10.5px] font-bold backdrop-blur-xs transition-colors cursor-pointer"
            title="Toggle Satellite vs Street View"
          >
            <Layers className="size-3 text-primary" />
            <span>{layerType === "street" ? "Satellite View" : "Street View"}</span>
          </button>
          <button
            type="button"
            onClick={fitCircleInView}
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-background/95 hover:bg-background text-foreground border border-border/80 shadow-md text-[10.5px] font-medium backdrop-blur-xs transition-colors cursor-pointer"
            title="Center circle in view"
          >
            <Maximize2 className="size-3 text-muted-foreground" />
            <span>Fit Circle</span>
          </button>
        </div>

        {/* Live Geofence Banner on Map */}
        <div className="absolute bottom-2 left-2 right-2 z-10 pointer-events-none flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-background/95 border border-border/80 shadow-lg text-[10.5px] backdrop-blur-xs">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="size-2 rounded-full bg-orange-500 animate-pulse shrink-0" />
            <span className="font-semibold text-foreground truncate">
              {officeName} Boundary
            </span>
            <span className="text-muted-foreground">
              (Radius: <strong>{radiusNum}m</strong>)
            </span>
          </div>
          <span className="text-[10px] text-muted-foreground font-mono shrink-0 hidden xs:inline">
            {latNum.toFixed(4)}, {lngNum.toFixed(4)}
          </span>
        </div>
      </div>

      <p className="text-[10.5px] text-muted-foreground leading-relaxed">
        👆 <strong>Drag the orange marker</strong> or <strong>click directly on your office building</strong> to set the center point. The dashed orange circle shows the exact boundary where employees are permitted to check in.
      </p>
    </div>
  );
}
