import React, { useState } from "react";
import { Pressable, StyleSheet, View, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import MapView from "./components/MapView";
import { SafeAreaView } from "react-native-safe-area-context";
import Leaderboard from "./components/Leaderboard";
import Comments from "./components/Comments";
import Users from "./components/Users";
import CreateComment from "./components/CreateComment";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Auth from "./components/Auth";

const tabs = [
  { key: "map", icon: "map-outline", iconActive: "map" },
  { key: "comments", icon: "chatbubbles-outline", iconActive: "chatbubbles" },
  // { key: "leaderboard", icon: "trophy-outline", iconActive: "trophy" },
  {
    key: "settings",
    icon: "person-circle-outline",
    iconActive: "person-circle",
  },
];

function AppContent() {
  const [activeTab, setActiveTab] = useState("map");
  const [mapFocus, setMapFocus] = useState(null);
  const [commentFocusId, setCommentFocusId] = useState(null);
  const [showCreateComment, setShowCreateComment] = useState(false);

  const { colors, isLoaded } = useTheme();
  const { user, isAuthLoaded } = useAuth();

  const showOnMap = (report) => {
    setMapFocus({
      id: report.id,
      lat: Number(report.latitude),
      lng: Number(report.longitude),
      plate: report.license_plate,
    });

    setActiveTab("map");
    setShowCreateComment(false);
  };

  const showComment = (id) => {
    setCommentFocusId(id);
    setActiveTab("comments");
  };

  const onTabPress = (key) => {
    if (activeTab !== key) {
      if (key === "map") setMapFocus(null);
      if (key === "comments") setCommentFocusId(null);
    }

    setShowCreateComment(false);
    setActiveTab(key);
  };

  if (!isLoaded || !isAuthLoaded) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  if (!user) return <Auth />;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        {showCreateComment ? (
          <CreateComment
            userId={user.id}
            onCancel={() => setShowCreateComment(false)}
            onCreated={() => {
              setShowCreateComment(false);
              setMapFocus(null);
              setActiveTab("map");
            }}
          />
        ) : (
          <>
            {activeTab === "map" && (
              <MapView focus={mapFocus} onMarkerPress={showComment} />
            )}

            {activeTab === "comments" && (
              <Comments onShowOnMap={showOnMap} focusId={commentFocusId} />
            )}

            {activeTab === "leaderboard" && <Leaderboard />}

            {activeTab === "settings" && <Users onShowOnMap={showOnMap} />}
          </>
        )}
      </View>

      {!showCreateComment && (
        <View style={styles.bottomBar}>
          <View
            style={[
              styles.bottomBarInner,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;

              return (
                <Pressable
                  key={tab.key}
                  onPress={() => onTabPress(tab.key)}
                  style={[
                    styles.tabItem,
                    isActive && {
                      backgroundColor: colors.divider,
                    },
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
                  onPress={() => setShowCreateComment(true)}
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
      )}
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

  addBtnImg: {
    height: 14,
    width: 14,
  },
});
