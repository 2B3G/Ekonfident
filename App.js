import React, { useState } from "react";
import { Pressable, StyleSheet, View, Image, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import MapView from "./components/MapView";
import { SafeAreaView } from "react-native-safe-area-context";
import Leaderboard from "./components/Leaderboard";
import Comments from "./components/Comments";
import Users from "./components/Users";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Auth from "./components/Auth";
import { scanLicensePlate } from "./components/PlateRecognizer";

const tabs = [
  { key: "map", icon: "map-outline", iconActive: "map" },
  { key: "comments", icon: "chatbubbles-outline", iconActive: "chatbubbles" },
  { key: "leaderboard", icon: "trophy-outline", iconActive: "trophy" },
  {
    key: "settings",
    icon: "person-circle-outline",
    iconActive: "person-circle",
  },
];

function AppContent() {
  const [activeTab, setActiveTab] = useState("map");
  const { colors, isLoaded } = useTheme();
  const { user, isAuthLoaded } = useAuth();

  const runScan = async (source) => {
    try {
      const result = await scanLicensePlate(source);
      if (!result) return; // użytkownik anulował

      if (!result.plate) {
        Alert.alert(
          "Nie znaleziono tablicy",
          "Spróbuj zrobić wyraźniejsze zdjęcie.",
        );
        return;
      }

      Alert.alert("Rozpoznano tablicę", result.plate);
    } catch (e) {
      console.error(e);
      Alert.alert("Błąd", e.message + "\n" + (e.stack || "").slice(0, 300));
    }
  };

  const handleAdd = () => {
    Alert.alert("Dodaj zdjęcie", "Skąd wziąć zdjęcie?", [
      { text: "Aparat", onPress: () => runScan("camera") },
      { text: "Galeria", onPress: () => runScan("gallery") },
      { text: "Anuluj", style: "cancel" },
    ]);
  };

  // Avoid a flash of the wrong theme while the saved settings load
  if (!isLoaded || !isAuthLoaded) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  if (!user) return <Auth />;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        {activeTab === "map" && <MapView />}
        {activeTab === "comments" && <Comments />}
        {activeTab === "leaderboard" && <Leaderboard />}
        {activeTab === "settings" && <Users />}
      </View>

      <View style={styles.bottomBar}>
        <View
          style={[
            styles.bottomBarInner,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[
                  styles.tabItem,
                  isActive && { backgroundColor: colors.divider },
                ]}
              >
                <Ionicons
                  name={isActive ? tab.iconActive : tab.icon}
                  size={22}
                  color={isActive ? colors.text : colors.tabInactive}
                />
                {isActive && (
                  <View
                    style={[
                      styles.tabIndicator,
                      { backgroundColor: colors.text },
                    ]}
                  />
                )}
              </Pressable>
            );
          })}

          {activeTab === "map" && (
            <>
              <View
                style={[styles.divider, { backgroundColor: colors.border }]}
              />
              <Pressable
                onPress={handleAdd}
                style={[styles.addBtn, { backgroundColor: colors.accent }]}
              >
                <Image
                  source={require("./assets/plus.png")}
                  style={[styles.addBtnImg, { tintColor: colors.accentText }]}
                />
              </Pressable>
            </>
          )}
        </View>
      </View>
    </View>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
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
    height: 22,
    width: 1,
  },

  bottomBar: {
    position: "absolute",
    bottom: 15,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  bottomBarInner: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 8,
    elevation: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    borderWidth: 1,
  },
  tabItem: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  tabIndicator: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 3,
  },

  addBtn: {
    height: 34,
    width: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
  },
  addBtnImg: { height: 14, width: 14 },
});
