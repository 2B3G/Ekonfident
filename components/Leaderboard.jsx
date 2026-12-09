import React, { useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  ScrollView,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../context/ThemeContext";

// --- Demo data — "miejscowość" will later come from your own geocoding/lookup ---
const rows = [
  { id: "1", flag: "🇵🇱", plate: "WZ 12345", town: "Warszawa", reports: 12 },
  { id: "2", flag: "🇩🇪", plate: "B AB 4521", town: "Kraków", reports: 8 },
  { id: "3", flag: "🇵🇱", plate: "GZ 45678", town: "Katowice", reports: 15 },
  { id: "4", flag: "🇺🇦", plate: "AA 1234 AA", town: "Wrocław", reports: 5 },
  { id: "5", flag: "🇵🇱", plate: "PO 54321", town: "Poznań", reports: 3 },
  { id: "6", flag: "🇨🇿", plate: "1AB 2345", town: "Gdańsk", reports: 9 },
  { id: "7", flag: "🇵🇱", plate: "KR 98765", town: "Warszawa", reports: 21 },
  { id: "8", flag: "🇸🇰", plate: "BA 123 XY", town: "Łódź", reports: 1 },
];

const uniqueTowns = [...new Set(rows.map((r) => r.town))];

function normalize(str) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function getReportColors(count, isDark) {
  if (isDark) {
    if (count >= 15) return { bg: "#4a2426", text: "#ff8a80" };
    if (count >= 6) return { bg: "#4a3a1f", text: "#ffcc80" };
    return { bg: "#1f3a28", text: "#81c995" };
  }
  if (count >= 15) return { bg: "#fdeceb", text: "#d64545" };
  if (count >= 6) return { bg: "#fef4e6", text: "#c98a2c" };
  return { bg: "#eaf7ee", text: "#3f9e5c" };
}

export default function Leaderboard() {
  const { colors, isDark } = useTheme();
  const [townQuery, setTownQuery] = useState("");
  const [plateQuery, setPlateQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const suggestions = useMemo(() => {
    if (!townQuery) return [];
    const q = normalize(townQuery);
    return uniqueTowns.filter(
      (t) => normalize(t).includes(q) && normalize(t) !== q,
    );
  }, [townQuery]);

  const filtered = useMemo(() => {
    return rows
      .filter((r) =>
        townQuery ? normalize(r.town).includes(normalize(townQuery)) : true,
      )
      .filter((r) =>
        plateQuery
          ? normalize(r.plate.replace(/\s/g, "")).includes(
              normalize(plateQuery.replace(/\s/g, "")),
            )
          : true,
      )
      .sort((a, b) => b.reports - a.reports);
  }, [townQuery, plateQuery]);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <Text style={[styles.header, { color: colors.text }]}>
        Najgorsze miejscowości
      </Text>

      {/* Filters */}
      <View style={styles.filtersRow}>
        <View style={styles.filterWrap}>
          <TextInput
            style={[
              styles.filterInp,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            placeholder="Filtruj: Miejscowość"
            placeholderTextColor={colors.placeholder}
            value={townQuery}
            onChangeText={(t) => {
              setTownQuery(t);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
          />
          {showSuggestions && suggestions.length > 0 && (
            <View
              style={[
                styles.suggestionsBox,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              {suggestions.map((s) => (
                <Pressable
                  key={s}
                  style={styles.suggestionItem}
                  onPress={() => {
                    setTownQuery(s);
                    setShowSuggestions(false);
                  }}
                >
                  <Text style={[styles.suggestionText, { color: colors.text }]}>
                    {s}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <View style={styles.filterWrap}>
          <TextInput
            style={[
              styles.filterInp,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            placeholder="Filtruj: Nr. rej."
            placeholderTextColor={colors.placeholder}
            value={plateQuery}
            onChangeText={setPlateQuery}
            autoCapitalize="characters"
            onFocus={() => setShowSuggestions(false)}
          />
        </View>
      </View>

      {/* Column labels */}
      <View style={styles.labelsRow}>
        <Text
          style={[
            styles.labelText,
            styles.colFlag,
            { color: colors.textMuted },
          ]}
        >
          Kraj
        </Text>
        <Text
          style={[
            styles.labelText,
            styles.colPlate,
            { color: colors.textMuted },
          ]}
        >
          Nr. rejestracyjny
        </Text>
        <Text
          style={[
            styles.labelText,
            styles.colTown,
            { color: colors.textMuted },
          ]}
        >
          Miejscowość
        </Text>
        <Text
          style={[
            styles.labelText,
            styles.colReports,
            { color: colors.textMuted },
          ]}
        >
          Liczba zgłoszeń
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScrollBeginDrag={() => setShowSuggestions(false)}
      >
        {filtered.map((r) => {
          const badge = getReportColors(r.reports, isDark);
          return (
            <View
              key={r.id}
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.colFlag}>
                <Text style={styles.flagText}>{r.flag}</Text>
              </View>

              <View style={styles.colPlate}>
                <Text style={[styles.plateText, { color: colors.text }]}>
                  {r.plate}
                </Text>
              </View>

              <View style={styles.colTown}>
                <Text
                  style={[styles.townText, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {r.town}
                </Text>
              </View>

              <View style={styles.colReports}>
                <View
                  style={[styles.reportsBadge, { backgroundColor: badge.bg }]}
                >
                  <Text style={[styles.reportsText, { color: badge.text }]}>
                    {r.reports}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}

        {filtered.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              Brak wyników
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
  header: {
    fontSize: 26,
    fontWeight: "700",
    marginTop: 8,
    marginBottom: 14,
  },

  filtersRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
    zIndex: 10,
  },
  filterWrap: {
    flex: 1,
    zIndex: 10,
  },
  filterInp: {
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 42,
    fontSize: 14,
    elevation: 4,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    borderWidth: 1,
  },
  suggestionsBox: {
    position: "absolute",
    top: 46,
    left: 0,
    right: 0,
    borderRadius: 14,
    paddingVertical: 4,
    elevation: 10,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    borderWidth: 1,
    zIndex: 20,
  },
  suggestionItem: {
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  suggestionText: {
    fontSize: 14,
  },

  labelsRow: {
    flexDirection: "row",
    paddingHorizontal: 18,
    marginBottom: 8,
  },
  labelText: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },

  listContent: {
    paddingBottom: 100,
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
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

  colFlag: { flex: 0.7, alignItems: "flex-start" },
  colPlate: { flex: 1.6 },
  colTown: { flex: 1.4 },
  colReports: { flex: 1.1, alignItems: "flex-end" },

  flagText: {
    fontSize: 22,
  },
  plateText: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  townText: {
    fontSize: 14,
  },

  reportsBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    minWidth: 34,
    alignItems: "center",
  },
  reportsText: {
    fontSize: 13,
    fontWeight: "700",
  },

  emptyState: {
    alignItems: "center",
    marginTop: 40,
  },
  emptyText: {
    fontSize: 14,
  },
});
