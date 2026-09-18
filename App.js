import React, { useState } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import MapView from "./components/MapView";
import { SafeAreaView } from "react-native-safe-area-context";

export default function App() {
  const [activeTab, setActiveTab] = useState("map");

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <View style={styles.content}>{activeTab === "map" && <MapView />}</View>

      <View style={styles.bottomBar}>
        <Pressable onPress={() => setActiveTab("map")}>
          <Text>Map</Text>
        </Pressable>

        <View style={styles.divider}></View>

        <Pressable onPress={() => setActiveTab("loads")}>
          <Text>Loads</Text>
        </Pressable>

        <View style={styles.divider}></View>

        <Pressable onPress={() => setActiveTab("settings")}>
          <Text>Settings</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  divider: {
    height: 50,
    width: 1.5,
    backgroundColor: "gray",
  },

  bottomBar: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: 50,
    flexDirection: "row",
    height: 60,
  },
});
