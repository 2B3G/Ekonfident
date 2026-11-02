import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { API_URL } from "../context/AuthContext";

const PAGE_SIZE = 20;

// "wz 123-45" -> "WZ12345" (same normalisation the server uses)
const normalizePlate = (p) => p.toUpperCase().replace(/[\s-]/g, "");

// ISO string -> "17.09.2026 • 14:32"
function formatDate(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} • ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

async function fetchComments(offset, plate) {
  let url = `${API_URL}/comments?limit=${PAGE_SIZE}&offset=${offset}`;
  if (plate) url += `&license_plate=${encodeURIComponent(plate)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("bad response");
  return res.json();
}

export default function Comments() {
  const { colors } = useTheme();

  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  // Used to ignore responses from outdated searches
  const requestId = useRef(0);

  const load = useCallback(async (plate, isRefresh = false) => {
    const id = ++requestId.current;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const data = await fetchComments(0, plate);
      if (id !== requestId.current) return;
      setItems(data);
      setHasMore(data.length === PAGE_SIZE);
    } catch (e) {
      if (id === requestId.current) {
        setError("Nie udało się pobrać komentarzy.");
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  // Load on mount, and re-search shortly after the user stops typing
  useEffect(() => {
    const t = setTimeout(() => load(normalizePlate(query)), query ? 350 : 0);
    return () => clearTimeout(t);
  }, [query, load]);

  const loadMore = async () => {
    if (loading || refreshing || loadingMore || !hasMore || error) return;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const data = await fetchComments(items.length, normalizePlate(query));
      if (id !== requestId.current) return;
      setItems((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        return [...prev, ...data.filter((c) => !seen.has(c.id))];
      });
      setHasMore(data.length === PAGE_SIZE);
    } catch (e) {
      // keep what we have; the user can pull to refresh
    } finally {
      setLoadingMore(false);
    }
  };

  const toggle = (id) => setExpandedId((prev) => (prev === id ? null : id));

  const renderItem = ({ item: c }) => {
    const isOpen = expandedId === c.id;
    return (
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Pressable style={styles.rowTop} onPress={() => toggle(c.id)}>
          <View style={styles.rowLeft}>
            <Text style={[styles.dateText, { color: colors.textMuted }]}>
              {formatDate(c.created_at)} • {c.username}
            </Text>
            <Text style={[styles.plateText, { color: colors.text }]}>
              {c.license_plate}
            </Text>
            <Text
              style={[styles.commentPreview, { color: colors.textSecondary }]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {c.comment}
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
          <View style={[styles.expanded, { borderTopColor: colors.divider }]}>
            <Image
              source={{ uri: c.photo_url }}
              style={[styles.photo, { backgroundColor: colors.divider }]}
              resizeMode="cover"
            />
            <Text style={[styles.fullComment, { color: colors.textSecondary }]}>
              {c.comment}
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <Text style={[styles.header, { color: colors.text }]}>Komentarze</Text>

      <TextInput
        style={[
          styles.filterInp,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            color: colors.text,
          },
        ]}
        placeholder="Szukaj: Nr. rej."
        placeholderTextColor={colors.placeholder}
        value={query}
        onChangeText={setQuery}
        autoCapitalize="characters"
        autoCorrect={false}
      />

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={colors.textMuted} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(c) => String(c.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          refreshing={refreshing}
          onRefresh={() => load(normalizePlate(query), true)}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                style={styles.footerLoader}
                color={colors.textMuted}
              />
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.centerState}>
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                {error || "Brak wyników"}
              </Text>
            </View>
          }
        />
      )}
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
  filterInp: {
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 42,
    fontSize: 14,
    marginBottom: 14,
    elevation: 4,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    borderWidth: 1,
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

  centerState: {
    alignItems: "center",
    marginTop: 40,
  },
  emptyText: {
    fontSize: 14,
  },
  footerLoader: {
    marginVertical: 16,
  },
});
