import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { WebView } from "react-native-webview";
import { useTheme } from "../context/ThemeContext";
import { API_URL } from "../context/AuthContext";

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

    // Highlighted pin for a report opened via "Pokaż na mapie"
    if (focus) {
      const marker = L.marker([focus.lat, focus.lng], {
        icon: L.divIcon({
          className: '',
          html: '<div class="pin"></div>',
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        }),
      }).addTo(map);

      // textContent keeps the plate from being parsed as HTML
      const label = document.createElement('span');
      label.textContent = focus.plate;
      marker.bindTooltip(label, { permanent: true, direction: 'top', offset: [0, -12] });
    }

    // One dot per report. Canvas rendering keeps it fast with thousands of points.
    const canvas = L.canvas({ padding: 0.5 });
    const layer = L.layerGroup().addTo(map);

    window.setMarkers = function (list) {
      layer.clearLayers();
      list.forEach(function (c) {
        if (focus && c.id === focus.id) return; // already shown as the big pin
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
  </script>
</body>
</html>
`;
}

export default function MapView({ focus = null, onMarkerPress }) {
  const { isDark, colors } = useTheme();
  const webRef = useRef(null);
  const [markers, setMarkers] = useState(null);
  const [loadTick, setLoadTick] = useState(0); // bumps every time the page finishes loading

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

  // Push markers into the page once both the data and the page are ready
  useEffect(() => {
    if (!markers || loadTick === 0) return;
    webRef.current?.injectJavaScript(
      `window.setMarkers && window.setMarkers(${JSON.stringify(markers)}); true;`,
    );
  }, [markers, loadTick]);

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

      <View style={styles.searchContainer}>
        <TextInput
          style={[
            styles.searchInp,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
          placeholder="Wyszukaj..."
          placeholderTextColor={colors.placeholder}
        />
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
    width: "100%",
    flexDirection: "row",
    justifyContent: "center",
    height: 50,
    paddingHorizontal: 16,
  },
  searchInp: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 20,
    paddingHorizontal: 16,
    fontSize: 15,
    elevation: 6,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    borderWidth: 1,
  },
});
