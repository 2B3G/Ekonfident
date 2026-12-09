import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../context/ThemeContext";
import { API_URL } from "../context/AuthContext";
import ReportCard from "./ReportCard";

const PAGE_SIZE = 20;

// "wz 123-45" -> "WZ12345" (same normalisation the server uses)
const normalizePlate = (p) => p.toUpperCase().replace(/[\s-]/g, "");

async function fetchComments(offset, plate) {
  let url = `${API_URL}/comments?limit=${PAGE_SIZE}&offset=${offset}`;
  if (plate) url += `&license_plate=${encodeURIComponent(plate)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("bad response");
  return res.json();
}

export default function Comments({ onShowOnMap, focusId = null }) {
  const { colors } = useTheme();

  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  // A comment opened from a map marker: shown at the top of the list, expanded
  const [pinned, setPinned] = useState(null);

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
      if (id === requestId.current)
        setError("Nie udało się pobrać komentarzy.");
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

  useEffect(() => {
    if (focusId == null) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/comments/${focusId}`);
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        setPinned(data);
        setExpandedId(data.id);
      } catch (e) {
        // ignore — the normal list still works
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [focusId]);

  const listData = pinned
    ? [pinned, ...items.filter((c) => c.id !== pinned.id)]
    : items;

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
        onChangeText={(t) => {
          setQuery(t);
          setPinned(null);
        }}
        autoCapitalize="characters"
        autoCorrect={false}
      />

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={colors.textMuted} />
        </View>
      ) : (
        <FlatList
          data={listData}
          keyExtractor={(c) => String(c.id)}
          renderItem={({ item }) => (
            <ReportCard
              item={item}
              showAuthor
              isOpen={expandedId === item.id}
              onToggle={() =>
                setExpandedId((prev) => (prev === item.id ? null : item.id))
              }
              onShowOnMap={onShowOnMap}
            />
          )}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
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
  container: { flex: 1, paddingHorizontal: 16 },
  header: { fontSize: 26, fontWeight: "700", marginTop: 8, marginBottom: 14 },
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
  listContent: { paddingBottom: 100 },
  centerState: { alignItems: "center", marginTop: 40 },
  emptyText: { fontSize: 14 },
  footerLoader: { marginVertical: 16 },
});
