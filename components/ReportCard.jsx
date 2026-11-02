import React, { useState } from "react";
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";

// ISO string -> "17.09.2026 • 14:32"
export function formatDate(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} • ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

function FullscreenPhoto({ uri, visible, onClose }) {
  const { width, height } = useWindowDimensions();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.viewer}>
        {/* pinch to zoom works on iOS; Android shows the photo fitted to screen */}
        <ScrollView
          style={styles.viewerScroll}
          contentContainerStyle={styles.viewerContent}
          maximumZoomScale={4}
          minimumZoomScale={1}
          centerContent
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
        >
          <Image
            source={{ uri }}
            style={{ width, height }}
            resizeMode="contain"
          />
        </ScrollView>

        <Pressable
          onPress={onClose}
          hitSlop={12}
          style={styles.closeBtn}
          accessibilityLabel="Zamknij zdjęcie"
        >
          <Ionicons name="close" size={24} color="#ffffff" />
        </Pressable>
      </View>
    </Modal>
  );
}

/**
 * Expandable report/comment card.
 * item: row from GET /comments
 */
export default function ReportCard({
  item,
  isOpen,
  onToggle,
  showAuthor,
  onShowOnMap,
}) {
  const { colors } = useTheme();
  const [photoOpen, setPhotoOpen] = useState(false);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <Pressable style={styles.rowTop} onPress={onToggle}>
        <View style={styles.rowLeft}>
          <Text style={[styles.dateText, { color: colors.textMuted }]}>
            {formatDate(item.created_at)}
            {showAuthor ? ` • ${item.username}` : ""}
          </Text>
          <Text style={[styles.plateText, { color: colors.text }]}>
            {item.license_plate}
          </Text>
          <Text
            style={[styles.commentPreview, { color: colors.textSecondary }]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {item.comment}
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
          <Pressable onPress={() => setPhotoOpen(true)}>
            <Image
              source={{ uri: item.photo_url }}
              style={[styles.photo, { backgroundColor: colors.divider }]}
              resizeMode="cover"
            />
            <View style={styles.expandHint}>
              <Ionicons name="expand-outline" size={16} color="#ffffff" />
            </View>
          </Pressable>

          <Text style={[styles.fullComment, { color: colors.textSecondary }]}>
            {item.comment}
          </Text>

          {onShowOnMap && (
            <Pressable
              onPress={() => onShowOnMap(item)}
              style={[styles.mapBtn, { backgroundColor: colors.accent }]}
            >
              <Ionicons
                name="location-outline"
                size={18}
                color={colors.accentText}
              />
              <Text style={[styles.mapBtnText, { color: colors.accentText }]}>
                Pokaż na mapie
              </Text>
            </Pressable>
          )}
        </View>
      )}

      <FullscreenPhoto
        uri={item.photo_url}
        visible={photoOpen}
        onClose={() => setPhotoOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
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
  rowLeft: { flex: 1, gap: 4 },
  dateText: { fontSize: 12 },
  plateText: { fontSize: 15, fontWeight: "700", letterSpacing: 0.3 },
  commentPreview: { fontSize: 13 },
  chevron: { marginTop: 2 },

  expanded: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  photo: { width: "100%", height: 180, borderRadius: 14 },
  expandHint: {
    position: "absolute",
    right: 10,
    bottom: 10,
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 10,
    padding: 5,
  },
  fullComment: { fontSize: 14, lineHeight: 20 },

  mapBtn: {
    height: 42,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 2,
  },
  mapBtnText: { fontSize: 14, fontWeight: "700" },

  viewer: { flex: 1, backgroundColor: "#000000" },
  viewerScroll: { flex: 1 },
  viewerContent: { flexGrow: 1, justifyContent: "center" },
  closeBtn: {
    position: "absolute",
    top: Platform.OS === "android" ? (StatusBar.currentHeight || 24) + 8 : 56,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
});
