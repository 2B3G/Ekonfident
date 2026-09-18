import React from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { WebView } from "react-native-webview";

const html = `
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
    }
  </style>
</head>

<body>
  <div id="map"></div>

  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

  <script>
    const map = L.map('map', {zoomControl: false}).setView([52.2297, 21.0122], 13);

    L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }
    ).addTo(map);

    L.marker([52.2297, 21.0122])
      .addTo(map)
      .bindPopup('Warsaw')
      .openPopup();
  </script>
</body>
</html>
`;

export default function MapView() {
  return (
    <View style={styles.container}>
      <WebView
        style={styles.webview}
        source={{ html }}
        originWhitelist={["*"]}
        javaScriptEnabled
        domStorageEnabled
      />

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInp}
          placeholder="Wyszukaj..."
          placeholderTextColor="#777"
        />
      </View>

      <Pressable style={styles.addBtn}>
        <Image
          source={require("../assets/plus.png")}
          style={styles.addBtnImg}
        />
      </Pressable>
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
  },
  searchInp: {
    width: 380,
    backgroundColor: "white",
    borderRadius: 30,
    paddingHorizontal: 15,
    fontSize: 16,
    elevation: 5,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  addBtn: {
    position: "absolute",
    bottom: 40,
    right: 20,
    backgroundColor: "white",
    borderRadius: 50,
    height: 60,
    width: 60,
    justifyContent: "center",
    alignItems: "center",
  },
  addBtnImg: {
    height: 30,
    width: 30,
  },
});
