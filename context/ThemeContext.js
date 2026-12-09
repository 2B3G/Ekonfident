import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY_DARK_MODE = "settings:darkMode";
const STORAGE_KEY_NOTIFICATIONS = "settings:notifications";

export const lightColors = {
  background: "#f6f6f7",
  card: "#ffffff",
  border: "#e8e8e8",
  divider: "#f0f0f0",
  text: "#1a1a1a",
  textSecondary: "#555555",
  textMuted: "#999999",
  placeholder: "#999999",
  accent: "#1a1a1a",
  accentText: "#ffffff",
  tabInactive: "#999999",
  tileUrl: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  tileAttribution: "&copy; OpenStreetMap contributors",
  mapBackground: "#f6f6f7",
  mapFilter: "none",
};

export const darkColors = {
  background: "#121212",
  card: "#1e1e1e",
  border: "#2c2c2e",
  divider: "#2c2c2e",
  text: "#f2f2f2",
  textSecondary: "#c2c2c2",
  textMuted: "#8a8a8a",
  placeholder: "#7a7a7a",
  accent: "#f2f2f2",
  accentText: "#121212",
  tabInactive: "#777777",
  tileUrl: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  tileAttribution: "&copy; OpenStreetMap contributors",
  mapBackground: "#121212",
  // Dark mode is the standard OSM map inverted + hue-rotated (free, no API key)
  mapFilter: "invert(1) hue-rotate(180deg) brightness(0.95) contrast(0.9)",
};

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load persisted settings once on app start
  useEffect(() => {
    (async () => {
      try {
        const [storedDarkMode, storedNotifications] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY_DARK_MODE),
          AsyncStorage.getItem(STORAGE_KEY_NOTIFICATIONS),
        ]);
        if (storedDarkMode !== null) setIsDark(storedDarkMode === "true");
        if (storedNotifications !== null) {
          setNotificationsEnabled(storedNotifications === "true");
        }
      } catch (e) {
        console.warn("Nie udało się wczytać ustawień:", e);
      } finally {
        setIsLoaded(true);
      }
    })();
  }, []);

  const setDarkMode = async (value) => {
    setIsDark(value);
    try {
      await AsyncStorage.setItem(STORAGE_KEY_DARK_MODE, String(value));
    } catch (e) {
      console.warn("Nie udało się zapisać trybu ciemnego:", e);
    }
  };

  const setNotifications = async (value) => {
    setNotificationsEnabled(value);
    try {
      await AsyncStorage.setItem(STORAGE_KEY_NOTIFICATIONS, String(value));
    } catch (e) {
      console.warn("Nie udało się zapisać ustawień powiadomień:", e);
    }
  };

  const colors = isDark ? darkColors : lightColors;

  return (
    <ThemeContext.Provider
      value={{
        isDark,
        colors,
        notificationsEnabled,
        setDarkMode,
        setNotifications,
        isLoaded,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme musi być używany wewnątrz <ThemeProvider>");
  }
  return ctx;
}
