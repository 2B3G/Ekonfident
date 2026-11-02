import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { useAuth, API_URL } from "../context/AuthContext";
import ReportCard from "./ReportCard";

export default function Users({ onShowOnMap }) {
  const {
    colors,
    isDark,
    notificationsEnabled,
    setDarkMode,
    setNotifications,
  } = useTheme();
  const { user, logout } = useAuth();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      setError("");
      try {
        // server caps limit at 100
        const res = await fetch(
          `${API_URL}/comments?user_id=${user.id}&limit=100`,
        );
        if (!res.ok) throw new Error("bad response");
        setReports(await res.json());
      } catch (e) {
        setError("Nie udało się pobrać zgłoszeń.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user.id],
  );

  useEffect(() => {
    load();
  }, [load]);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
          />
        }
      >
        <Text style={[styles.pageHeader, { color: colors.text }]}>
          Ustawienia
        </Text>

        <View
          style={[
            styles.settingsCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.settingsRow}>
            <View style={styles.settingsLeft}>
              <Ionicons name="moon-outline" size={20} color={colors.text} />
              <Text style={[styles.settingsLabel, { color: colors.text }]}>
                Tryb ciemny
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={setDarkMode}
              trackColor={{ false: "#e0e0e0", true: colors.accent }}
              thumbColor="#ffffff"
              ios_backgroundColor="#e0e0e0"
            />
          </View>

          <View
            style={[
              styles.settingsDivider,
              { backgroundColor: colors.divider },
            ]}
          />

          <View style={styles.settingsRow}>
            <View style={styles.settingsLeft}>
              <Ionicons
                name="notifications-outline"
                size={20}
                color={colors.text}
              />
              <Text style={[styles.settingsLabel, { color: colors.text }]}>
                Powiadomienia
              </Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotifications}
              trackColor={{ false: "#e0e0e0", true: colors.accent }}
              thumbColor="#ffffff"
              ios_backgroundColor="#e0e0e0"
            />
          </View>

          <View
            style={[
              styles.settingsDivider,
              { backgroundColor: colors.divider },
            ]}
          />

          <Pressable style={styles.settingsRow} onPress={logout}>
            <View style={styles.settingsLeft}>
              <Ionicons name="log-out-outline" size={20} color={colors.text} />
              <Text style={[styles.settingsLabel, { color: colors.text }]}>
                Wyloguj ({user?.login})
              </Text>
            </View>
          </Pressable>
        </View>

        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>
          Moje zgłoszenia{!loading && !error ? ` (${reports.length})` : ""}
        </Text>

        {loading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator color={colors.textMuted} />
          </View>
        ) : (
          reports.map((r) => (
            <ReportCard
              key={r.id}
              item={r}
              isOpen={expandedId === r.id}
              onToggle={() =>
                setExpandedId((prev) => (prev === r.id ? null : r.id))
              }
              onShowOnMap={onShowOnMap}
            />
          ))
        )}

        {!loading && (error || reports.length === 0) && (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {error || "Brak zgłoszeń"}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  pageHeader: {
    fontSize: 26,
    fontWeight: "700",
    marginTop: 8,
    marginBottom: 14,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.3,
    marginTop: 22,
    marginBottom: 8,
    marginLeft: 4,
  },

  settingsCard: {
    borderRadius: 18,
    paddingHorizontal: 18,
    elevation: 5,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    borderWidth: 1,
  },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
  },
  settingsLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  settingsLabel: { fontSize: 15, fontWeight: "500" },
  settingsDivider: { height: 1 },

  listContent: { paddingBottom: 100 },

  emptyState: { alignItems: "center", marginTop: 40 },
  emptyText: { fontSize: 14 },
});
