import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Image,
  Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";

// --- Demo data — swap for the user's real report history later ---
// (photo is a placeholder image URL for now, same idea as the earlier
// "Miejscowość" placeholder values)
const reports = [
  {
    id: "1",
    date: "17.09.2026",
    time: "14:32",
    plate: "WZ 12345",
    comment:
      "Samochód zaparkowany na miejscu dla niepełnosprawnych bez uprawnień, blokuje wjazd karetce na teren szpitala.",
    photo: "https://picsum.photos/seed/report1/600/400",
  },
  {
    id: "2",
    date: "15.09.2026",
    time: "09:07",
    plate: "GZ 45678",
    comment: "Parkowanie na chodniku, utrudnia przejście z wózkiem.",
    photo: "https://picsum.photos/seed/report2/600/400",
  },
  {
    id: "3",
    date: "12.09.2026",
    time: "19:45",
    plate: "KR 98765",
    comment:
      "Pojazd zablokował wjazd na posesję na kilka godzin, wezwana straż miejska.",
    photo: "https://picsum.photos/seed/report3/600/400",
  },
  {
    id: "4",
    date: "08.09.2026",
    time: "11:58",
    plate: "PO 54321",
    comment: "Parkowanie na kopercie bez karty parkingowej.",
    photo: "https://picsum.photos/seed/report4/600/400",
  },
];

export default function Users() {
  const {
    colors,
    isDark,
    notificationsEnabled,
    setDarkMode,
    setNotifications,
  } = useTheme();
  const { user, logout } = useAuth();
  const [expandedId, setExpandedId] = useState(null);

  const toggle = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.listContent}>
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
          Moje zgłoszenia
        </Text>

        {reports.map((r) => {
          const isOpen = expandedId === r.id;
          return (
            <View
              key={r.id}
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Pressable style={styles.rowTop} onPress={() => toggle(r.id)}>
                <View style={styles.rowLeft}>
                  <Text style={[styles.dateText, { color: colors.textMuted }]}>
                    {r.date} • {r.time}
                  </Text>
                  <Text style={[styles.plateText, { color: colors.text }]}>
                    {r.plate}
                  </Text>
                  <Text
                    style={[
                      styles.commentPreview,
                      { color: colors.textSecondary },
                    ]}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {r.comment}
                  </Text>
                </View>

                <Ionicons
                  name={isOpen ? "chevron-up-outline" : "chevron-down-outline"}
                  size={20}
                  color={colors.textMuted}
                  style={styles.chevron}
                />
              </Pressable>

              {isOpen && (
                <View
                  style={[styles.expanded, { borderTopColor: colors.divider }]}
                >
                  <Image
                    source={{ uri: r.photo }}
                    style={[styles.photo, { backgroundColor: colors.divider }]}
                    resizeMode="cover"
                  />
                  <Text
                    style={[
                      styles.fullComment,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {r.comment}
                  </Text>
                </View>
              )}
            </View>
          );
        })}

        {reports.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              Brak zgłoszeń
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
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
  settingsLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  settingsLabel: {
    fontSize: 15,
    fontWeight: "500",
  },
  settingsDivider: {
    height: 1,
  },

  listContent: {
    paddingBottom: 100,
  },

  card: {
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 18,
    marginBottom: 10,
    elevation: 5,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    borderWidth: 1,
  },

  rowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  rowLeft: {
    flex: 1,
    gap: 4,
  },

  dateText: {
    fontSize: 12,
  },
  plateText: {
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  commentPreview: {
    fontSize: 13,
  },

  chevron: {
    marginTop: 2,
  },

  expanded: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  photo: {
    width: "100%",
    height: 180,
    borderRadius: 14,
  },
  fullComment: {
    fontSize: 14,
    lineHeight: 20,
  },

  emptyState: {
    alignItems: "center",
    marginTop: 40,
  },
  emptyText: {
    fontSize: 14,
  },
});
