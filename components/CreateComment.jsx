import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { File } from "expo-file-system";
import { useTheme } from "../context/ThemeContext";
import { API_URL } from "../context/AuthContext";
import { scanLicensePlate } from "./PlateRecognizer";
import { SafeAreaView } from "react-native-safe-area-context";
import useKeyboardAwareScroll from "./useKeyboardAwareScroll";

export default function CreateComment({ onCancel, onCreated, userId }) {
  const { colors } = useTheme();
  const { scrollRef, onInputFocus, onScroll, scrollEventThrottle, keyboardHeight } =
    useKeyboardAwareScroll();

  const plateRef = useRef(null);
  const commentRef = useRef(null);

  const [photo, setPhoto] = useState(null);
  const [plate, setPlate] = useState("");
  const [comment, setComment] = useState("");
  const [detectedPlates, setDetectedPlates] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const choosePhoto = async (source) => {
    try {
      setScanning(true);
      setDetectedPlates([]);

      const result = await scanLicensePlate(source);

      if (!result) return;

      setPhoto(result.uri);

      const rawResults = Array.isArray(result.raw)
        ? result.raw
        : (result.raw?.results ?? []);

      const plates = rawResults
        .filter((item) => item.plate?.props?.plate?.length > 0)
        .map((item, index) => ({
          id: index,
          value: item.plate.props.plate[0].value.toUpperCase(),
          score: item.plate.score,
        }));

      setDetectedPlates(plates);

      if (plates.length === 1) {
        setPlate(plates[0].value);
      } else if (plates.length > 1) {
        setPlate("");
      } else {
        setPlate(result.plate ?? "");

        if (!result.plate) {
          Alert.alert(
            "Nie znaleziono tablicy",
            "Nie udało się rozpoznać numeru. Możesz wpisać go ręcznie.",
          );
        }
      }
    } catch (error) {
      console.error("Plate recognition error:", error);
      Alert.alert(
        "Błąd",
        error.message || "Nie udało się przetworzyć zdjęcia.",
      );
    } finally {
      setScanning(false);
    }
  };

  const submit = async () => {
    if (!photo) {
      Alert.alert("Brak zdjęcia", "Najpierw wybierz zdjęcie.");
      return;
    }

    if (!plate.trim() || !comment.trim()) {
      Alert.alert("Brak danych", "Podaj numer rejestracyjny i komentarz.");
      return;
    }

    if (!userId) {
      Alert.alert("Błąd", "Nie udało się ustalić użytkownika.");
      return;
    }

    try {
      setSubmitting(true);

      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        throw new Error("Brak zgody na dostęp do lokalizacji.");
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const photoFile = new File(photo);
      const formData = new FormData();

      formData.append("photo", photoFile, `report-${Date.now()}.jpg`);
      formData.append("user_id", String(userId));
      formData.append("license_plate", plate.trim().toUpperCase());
      formData.append("comment", comment.trim());
      formData.append("latitude", String(position.coords.latitude));
      formData.append("longitude", String(position.coords.longitude));

      const baseUrl = API_URL.replace(/\/+$/, "");

      const response = await fetch(`${baseUrl}/comments`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `API error: ${response.status}`);
      }

      Alert.alert("Wysłano!", "Zgłoszenie zostało dodane.");
      onCreated?.();
    } catch (error) {
      console.error("Create report error:", error);
      Alert.alert("Błąd", error.message || "Nie udało się wysłać zgłoszenia.");
    } finally {
      setSubmitting(false);
    }
  };

  const buttonStyle = {
    backgroundColor: colors.card,
    borderColor: colors.border,
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={styles.screen}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onCancel} hitSlop={12} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>

          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Nowe zgłoszenie
          </Text>

          <View style={styles.headerSpacer} />
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: 40 + keyboardHeight },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            onScroll={onScroll}
            scrollEventThrottle={scrollEventThrottle}
          >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Zdjęcie pojazdu
          </Text>

          <Text style={[styles.description, { color: colors.placeholder }]}>
            Zrób zdjęcie tablicy rejestracyjnej albo wybierz istniejące zdjęcie.
          </Text>

          {photo ? (
            <View style={styles.previewContainer}>
              <Image source={{ uri: photo }} style={styles.preview} />

              <Pressable
                style={styles.changePhoto}
                onPress={() => {
                  setPhoto(null);
                  setPlate("");
                  setDetectedPlates([]);
                }}
              >
                <Ionicons name="refresh" size={17} color="#fff" />
                <Text style={styles.changePhotoText}>Zmień zdjęcie</Text>
              </Pressable>
            </View>
          ) : (
            <View
              style={[styles.photoPlaceholder, { borderColor: colors.border }]}
            >
              {scanning ? (
                <ActivityIndicator size="large" color={colors.accent} />
              ) : (
                <Ionicons
                  name="camera-outline"
                  size={42}
                  color={colors.placeholder}
                />
              )}

              <Text
                style={[styles.placeholderText, { color: colors.placeholder }]}
              >
                {scanning ? "Rozpoznawanie tablicy..." : "Nie wybrano zdjęcia"}
              </Text>
            </View>
          )}

          <View style={styles.photoButtons}>
            <Pressable
              disabled={scanning || submitting}
              onPress={() => choosePhoto("camera")}
              style={[styles.photoButton, buttonStyle]}
            >
              <Ionicons name="camera-outline" size={20} color={colors.text} />
              <Text style={[styles.buttonText, { color: colors.text }]}>
                Aparat
              </Text>
            </Pressable>

            <Pressable
              disabled={scanning || submitting}
              onPress={() => choosePhoto("gallery")}
              style={[styles.photoButton, buttonStyle]}
            >
              <Ionicons name="images-outline" size={20} color={colors.text} />
              <Text style={[styles.buttonText, { color: colors.text }]}>
                Galeria
              </Text>
            </Pressable>
          </View>

          {detectedPlates.length > 0 && (
            <View style={styles.detectedPlatesContainer}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Wykryte tablice ({detectedPlates.length})
              </Text>

              <Text style={[styles.description, { color: colors.placeholder }]}>
                Wybierz tablicę, którą chcesz przypisać do zgłoszenia.
              </Text>

              {detectedPlates.map((item) => {
                const selected = plate === item.value;

                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setPlate(item.value)}
                    style={[
                      styles.detectedPlate,
                      {
                        backgroundColor: selected ? colors.accent : colors.card,
                        borderColor: selected ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <View>
                      <Text
                        style={[
                          styles.detectedPlateText,
                          {
                            color: selected ? colors.accentText : colors.text,
                          },
                        ]}
                      >
                        {item.value}
                      </Text>

                      <Text
                        style={{
                          color: selected
                            ? colors.accentText
                            : colors.placeholder,
                          fontSize: 12,
                          marginTop: 3,
                        }}
                      >
                        Pewność wykrycia: {Math.round(item.score * 100)}%
                      </Text>
                    </View>

                    <Ionicons
                      name={selected ? "checkmark-circle" : "ellipse-outline"}
                      size={23}
                      color={selected ? colors.accentText : colors.placeholder}
                    />
                  </Pressable>
                );
              })}
            </View>
          )}

          <Text
            style={[
              styles.sectionTitle,
              styles.fieldTitle,
              { color: colors.text },
            ]}
          >
            Numer rejestracyjny
          </Text>

          <TextInput
            ref={plateRef}
            value={plate}
            onChangeText={setPlate}
            onFocus={() => onInputFocus(plateRef)}
            autoCapitalize="characters"
            placeholder="Np. WA 12345"
            placeholderTextColor={colors.placeholder}
            editable={!submitting}
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          />

          <Text
            style={[
              styles.sectionTitle,
              styles.fieldTitle,
              { color: colors.text },
            ]}
          >
            Komentarz
          </Text>

          <TextInput
            ref={commentRef}
            value={comment}
            onChangeText={setComment}
            onFocus={() => onInputFocus(commentRef)}
            placeholder="Opisz sytuację..."
            placeholderTextColor={colors.placeholder}
            multiline
            textAlignVertical="top"
            editable={!submitting}
            style={[
              styles.input,
              styles.commentInput,
              {
                color: colors.text,
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          />

          <View style={styles.locationInfo}>
            <Ionicons
              name="location-outline"
              size={18}
              color={colors.placeholder}
            />

            <Text style={[styles.locationText, { color: colors.placeholder }]}>
              Aktualna lokalizacja GPS zostanie dołączona podczas wysyłania.
            </Text>
          </View>

          <Pressable
            disabled={scanning || submitting}
            onPress={submit}
            style={[
              styles.submitButton,
              { backgroundColor: colors.accent },
              (scanning || submitting) && styles.disabledButton,
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={colors.accentText} />
            ) : (
              <>
                <Ionicons
                  name="send-outline"
                  size={19}
                  color={colors.accentText}
                />
                <Text style={[styles.submitText, { color: colors.accentText }]}>
                  Wyślij zgłoszenie
                </Text>
              </>
            )}
          </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
  },
  header: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  headerSpacer: {
    width: 34,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
    marginBottom: 14,
  },
  photoPlaceholder: {
    height: 190,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  placeholderText: {
    fontSize: 13,
  },
  previewContainer: {
    height: 230,
    borderRadius: 16,
    overflow: "hidden",
  },
  preview: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  changePhoto: {
    position: "absolute",
    right: 10,
    bottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  changePhotoText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  photoButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 12,
  },
  photoButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  detectedPlatesContainer: {
    marginTop: 22,
  },
  detectedPlate: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  detectedPlateText: {
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: 1,
  },
  fieldTitle: {
    marginTop: 24,
    marginBottom: 9,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
  },
  commentInput: {
    minHeight: 115,
  },
  locationInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
  },
  locationText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  submitButton: {
    minHeight: 52,
    borderRadius: 14,
    marginTop: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  submitText: {
    fontSize: 15,
    fontWeight: "700",
  },
  disabledButton: {
    opacity: 0.6,
  },
});
