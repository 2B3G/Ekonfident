import React from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { WebView } from "react-native-webview";
import { useTheme } from "../context/ThemeContext";

function buildHtml(tileUrl, attribution, background) {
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
  </style>
</head>

<body>
  <div id="map"></div>

  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

  <script>
    const map = L.map('map', {zoomControl: false}).setView([52.2297, 21.0122], 13);

    L.tileLayer(
      '${tileUrl}',
      {
        maxZoom: 19,
        attribution: '${attribution}'
      }
    ).addTo(map);

  </script>
</body>
</html>
`;
}

export default function MapView() {
  const { isDark, colors } = useTheme();

  const html = buildHtml(
    colors.tileUrl,
    colors.tileAttribution,
    colors.mapBackground,
  );

  return (
    <View style={styles.container}>
      <WebView
        // remounts the WebView when the theme flips so the new tile layer loads cleanly
        key={isDark ? "dark" : "light"}
        style={styles.webview}
        source={{ html }}
        originWhitelist={["*"]}
        javaScriptEnabled
        domStorageEnabled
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
  container: {
    flex: 1,
  },
  webview: {
    flex: 1,
  },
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
