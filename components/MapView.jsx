import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { API_URL } from "../context/AuthContext";

// Same normalisation the server uses: "wz 123-45" -> "WZ12345"
const normalizePlate = (p) => p.toUpperCase().replace(/[\s-]/g, "");

const MIN_QUERY_LENGTH = 2;

// focus: { id, lat, lng, plate } | null  -> centers the map and drops a labelled pin
// Report markers are added afterwards through window.setMarkers (see MapView below),
// so loading them never reloads the map itself.
function buildHtml(tileUrl, attribution, background, focus, mapFilter = "none") {
  // escape "<" so a plate can never break out of the <script> block
  const focusJson = focus
    ? JSON.stringify(focus).replace(/</g, "\\u003c")
    : "null";

  return `
<!DOCTYPE html>
<html>
<head>
  <meta
    name="viewport"
    content="width=device-width, initial-scale=1.0, maximum-scale=1.0"
  />

  <link
    rel="stylesheet"
    href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
  />

  <style>
    html, body, #map {
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0;
      background: ${background};
    }
    /* Dark mode: invert only the tiles so pins/markers keep their colours */
    .leaflet-tile-pane {
      filter: ${mapFilter};
    }
    .pin {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: #d64545;
      border: 3px solid #ffffff;
      box-shadow: 0 2px 8px rgba(0,0,0,0.4);
      box-sizing: border-box;
    }
  </style>
</head>

<body>
  <div id="map"></div>

  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

  <script>
    const focus = ${focusJson};

    const map = L.map('map', {zoomControl: false}).setView(
      focus ? [focus.lat, focus.lng] : [52.2297, 21.0122],
      focus ? 17 : 13
    );

    L.tileLayer(
      '${tileUrl}',
      {
        maxZoom: 19,
        attribution: '${attribution}'
      }
    ).addTo(map);

    // One dot per report. Canvas rendering keeps it fast with thousands of points.
    const canvas = L.canvas({ padding: 0.5 });
    const layer = L.layerGroup().addTo(map);

    // Report highlighted with the big pin (id) and the list currently on the map
    let activeFocusId = focus ? focus.id : null;
    let latestMarkers = [];

    function setFocusPin(lat, lng, plate) {
      if (window.focusPin) {
        map.removeLayer(window.focusPin);
      }
      const marker = L.marker([lat, lng], {
        icon: L.divIcon({
          className: '',
          html: '<div class="pin"></div>',
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        }),
      }).addTo(map);

      // textContent keeps the plate from being parsed as HTML
      const label = document.createElement('span');
      label.textContent = plate;
      marker.bindTooltip(label, { permanent: true, direction: 'top', offset: [0, -12] });

      window.focusPin = marker;
    }

    // Highlighted pin for a report opened via "Pokaż na mapie"
    if (focus) {
      setFocusPin(focus.lat, focus.lng, focus.plate);
    }

    window.setMarkers = function (list) {
      latestMarkers = list || [];
      layer.clearLayers();
      latestMarkers.forEach(function (c) {
        if (activeFocusId != null && c.id === activeFocusId) return; // shown as the big pin
        L.circleMarker([c.lat, c.lng], {
          renderer: canvas,
          radius: 9,
          color: '#ffffff',
          weight: 2,
          fillColor: '#d64545',
          fillOpacity: 1,
        })
          .on('click', function () {
            window.ReactNativeWebView.postMessage(
              JSON.stringify({ type: 'marker', id: c.id })
            );
          })
          .addTo(layer);
      });
    };

    // Called from React when a plate is picked in the search box.
    window.focusOn = function (lat, lng, plate, id) {
      activeFocusId = id;
      setFocusPin(lat, lng, plate);
      map.setView([lat, lng], 17, { animate: true });
      window.setMarkers(latestMarkers); // drop the dot that the pin replaces
    };
  </script>
</body>
</html>
`;
}

// Collapse the server's rows into one suggestion per plate (newest report wins).
function toSuggestions(rows) {
  const byPlate = new Map();

  for (const row of rows) {
    const plate = (row.license_plate || "").trim();
    if (!plate) continue;

    const existing = byPlate.get(plate);
    if (existing) {
      existing.count += 1;
      continue;
    }

    byPlate.set(plate, {
      id: row.id,
      plate,
      lat: Number(row.latitude),
      lng: Number(row.longitude),
      comment: row.comment || "",
      count: 1,
    });
  }

  return Array.from(byPlate.values());
}

export default function MapView({ focus = null, onMarkerPress }) {
  const { isDark, colors } = useTheme();
  const webRef = useRef(null);
  const [markers, setMarkers] = useState(null);
  const [loadTick, setLoadTick] = useState(0); // bumps every time the page finishes loading

  // Plate search state
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchFocus, setSearchFocus] = useState(null);

  const requestId = useRef(0);
  const searchFocusRef = useRef(null);

  useEffect(() => {
    searchFocusRef.current = searchFocus;
  }, [searchFocus]);

  // A report opened from the comments tab takes over as the highlighted pin
  useEffect(() => {
    setSearchFocus(null);
    setQuery("");
    setSuggestions([]);
    setShowSuggestions(false);
  }, [focus?.id]);

  // Fetch every report location once when the map opens
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/comments/locations`);
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        setMarkers(
          data.map((r) => ({
            id: r.id,
            lat: Number(r.latitude),
            lng: Number(r.longitude),
          })),
        );
      } catch (e) {
        // offline / server down: the map still works, just without markers
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Push markers into the page once both the data and the page are ready,
  // then re-apply the search highlight (the page reloads on theme change).
  useEffect(() => {
    if (!markers || loadTick === 0) return;
    const f = searchFocusRef.current;
    const focusJs = f
      ? `window.focusOn && window.focusOn(${f.lat}, ${f.lng}, ${JSON.stringify(
          f.plate,
        )}, ${Number(f.id)});`
      : "";
    webRef.current?.injectJavaScript(
      `window.setMarkers && window.setMarkers(${JSON.stringify(
        markers,
      )}); ${focusJs} true;`,
    );
  }, [markers, loadTick]);

  // Debounced plate autocomplete against GET /comments?license_plate=...
  useEffect(() => {
    const normalized = normalizePlate(query);

    if (normalized.length < MIN_QUERY_LENGTH) {
      setSearching(false);
      setSuggestions([]);
      return;
    }

    setSearching(true);
    const id = ++requestId.current;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `${API_URL}/comments?limit=20&license_plate=${encodeURIComponent(
            normalized,
          )}`,
        );
        if (!res.ok) throw new Error("bad response");
        const data = await res.json();
        if (id !== requestId.current) return;
        setSuggestions(toSuggestions(Array.isArray(data) ? data : []));
      } catch (e) {
        if (id === requestId.current) setSuggestions([]);
      } finally {
        if (id === requestId.current) setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const selectSuggestion = (item) => {
    Keyboard.dismiss();
    setQuery(item.plate);
    setSearchFocus(item);
    setShowSuggestions(false);
    setSuggestions([]);

    webRef.current?.injectJavaScript(
      `window.focusOn && window.focusOn(${item.lat}, ${item.lng}, ${JSON.stringify(
        item.plate,
      )}, ${Number(item.id)}); true;`,
    );
  };

  const clearSearch = () => {
    setQuery("");
    setSuggestions([]);
    setSearching(false);
  };

  const html = useMemo(
    () =>
      buildHtml(
        colors.tileUrl,
        colors.tileAttribution,
        colors.mapBackground,
        focus,
        colors.mapFilter,
      ),
    [
      colors.tileUrl,
      colors.tileAttribution,
      colors.mapBackground,
      focus,
      colors.mapFilter,
    ],
  );

  const onMessage = (e) => {
    try {
      const msg = JSON.parse(e.nativeEvent.data);
      if (msg.type === "marker" && onMarkerPress) onMarkerPress(msg.id);
    } catch (err) {
      // ignore malformed messages
    }
  };

  const normalizedQuery = normalizePlate(query);
  const showList =
    showSuggestions && normalizedQuery.length >= MIN_QUERY_LENGTH;
  const noResults = showList && !searching && suggestions.length === 0;

  return (
    <View style={styles.container}>
      <WebView
        ref={webRef}
        // remounts the WebView when the theme flips or the focused report changes
        key={`${isDark ? "dark" : "light"}-${focus?.id ?? "none"}`}
        style={styles.webview}
        source={{ html }}
        originWhitelist={["*"]}
        javaScriptEnabled
        domStorageEnabled
        onLoadEnd={() => setLoadTick((t) => t + 1)}
        onMessage={onMessage}
      />

      <View style={styles.searchContainer} pointerEvents="box-none">
        <View style={styles.searchRow}>
          <TextInput
            style={[
              styles.searchInp,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            placeholder="Wyszukaj po nr rej..."
            placeholderTextColor={colors.placeholder}
            value={query}
            onChangeText={(t) => {
              setQuery(t);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            onSubmitEditing={() => {
              if (suggestions.length > 0) selectSuggestion(suggestions[0]);
            }}
            returnKeyType="search"
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
          />

          {query.length > 0 && (
            <Pressable
              onPress={clearSearch}
              hitSlop={10}
              style={styles.clearBtn}
              accessibilityLabel="Wyczyść wyszukiwanie"
            >
              <Ionicons
                name="close-circle"
                size={18}
                color={colors.textMuted}
              />
            </Pressable>
          )}
        </View>

        {showList && (
          <View
            style={[
              styles.suggestions,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            {searching && suggestions.length === 0 && (
              <View style={styles.statusRow}>
                <ActivityIndicator size="small" color={colors.textMuted} />
                <Text style={[styles.statusText, { color: colors.textMuted }]}>
                  Szukam...
                </Text>
              </View>
            )}

            {noResults && (
              <View style={styles.statusRow}>
                <Text style={[styles.statusText, { color: colors.textMuted }]}>
                  Brak wyników
                </Text>
              </View>
            )}

            {suggestions.length > 0 && (
              <ScrollView keyboardShouldPersistTaps="handled">
                {suggestions.map((item, index) => (
                  <Pressable
                    key={item.plate}
                    onPress={() => selectSuggestion(item)}
                    style={[
                      styles.suggestionItem,
                      index > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: colors.divider,
                      },
                    ]}
                  >
                    <View style={styles.suggestionTextWrap}>
                      <Text
                        style={[styles.suggestionPlate, { color: colors.text }]}
                      >
                        {item.plate}
                      </Text>
                      <Text
                        style={[
                          styles.suggestionPreview,
                          { color: colors.textMuted },
                        ]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {item.comment}
                      </Text>
                    </View>

                    <View style={styles.suggestionMeta}>
                      {item.count > 1 && (
                        <Text
                          style={[
                            styles.suggestionCount,
                            { color: colors.textMuted },
                          ]}
                        >
                          {item.count}×
                        </Text>
                      )}
                      <Ionicons
                        name="locate-outline"
                        size={18}
                        color={colors.textMuted}
                      />
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  webview: { flex: 1 },
  searchContainer: {
    position: "absolute",
    top: 40,
    left: 0,
    right: 0,
    alignItems: "center",
    paddingHorizontal: 16,
    zIndex: 10,
  },
  searchRow: {
    width: "100%",
    maxWidth: 420,
    height: 50,
    justifyContent: "center",
  },
  searchInp: {
    width: "100%",
    height: 50,
    borderRadius: 20,
    paddingLeft: 16,
    paddingRight: 44,
    fontSize: 15,
    elevation: 6,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    borderWidth: 1,
  },
  clearBtn: {
    position: "absolute",
    right: 14,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  suggestions: {
    width: "100%",
    maxWidth: 420,
    marginTop: 8,
    maxHeight: 260,
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    elevation: 12,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
  },
  suggestionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  suggestionTextWrap: { flex: 1, gap: 2 },
  suggestionPlate: { fontSize: 15, fontWeight: "700", letterSpacing: 0.3 },
  suggestionPreview: { fontSize: 12 },
  suggestionMeta: { flexDirection: "row", alignItems: "center", gap: 6 },
  suggestionCount: { fontSize: 12, fontWeight: "600" },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
  },
  statusText: { fontSize: 13 },
});
