import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import useKeyboardAwareScroll from "./useKeyboardAwareScroll";

export default function Auth() {
  const { colors } = useTheme();
  const { login, register } = useAuth();
  const { scrollRef, onInputFocus, onScroll, scrollEventThrottle, keyboardHeight } =
    useKeyboardAwareScroll();

  const loginRef = useRef(null);
  const passwordRef = useRef(null);

  const [isRegister, setIsRegister] = useState(false);
  const [loginName, setLoginName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (loading) return;
    if (!loginName.trim() || !password) {
      setError("Wpisz login i hasło.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      if (isRegister) await register(loginName.trim(), password);
      else await login(loginName.trim(), password);
    } catch (e) {
      setError(e.message);
      setLoading(false);
    }
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.card,
      borderColor: colors.border,
      color: colors.text,
    },
  ];

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: 32 + keyboardHeight },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onScroll={onScroll}
          scrollEventThrottle={scrollEventThrottle}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.header, { color: colors.text }]}>
            {isRegister ? "Rejestracja" : "Logowanie"}
          </Text>

          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <TextInput
              ref={loginRef}
              style={inputStyle}
              placeholder="Login"
              placeholderTextColor={colors.placeholder}
              value={loginName}
              onChangeText={setLoginName}
              onFocus={() => onInputFocus(loginRef)}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TextInput
              ref={passwordRef}
              style={inputStyle}
              placeholder="Hasło"
              placeholderTextColor={colors.placeholder}
              value={password}
              onChangeText={setPassword}
              onFocus={() => onInputFocus(passwordRef)}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              onSubmitEditing={submit}
            />

            {!!error && <Text style={styles.error}>{error}</Text>}

            <Pressable
              onPress={submit}
              disabled={loading}
              style={[styles.button, { backgroundColor: colors.accent }]}
            >
              {loading ? (
                <ActivityIndicator color={colors.accentText} />
              ) : (
                <Text style={[styles.buttonText, { color: colors.accentText }]}>
                  {isRegister ? "Zarejestruj się" : "Zaloguj się"}
                </Text>
              )}
            </Pressable>
          </View>

          <Pressable
            onPress={() => {
              setIsRegister((v) => !v);
              setError("");
            }}
          >
            <Text style={[styles.switchText, { color: colors.textMuted }]}>
              {isRegister
                ? "Masz już konto? Zaloguj się"
                : "Nie masz konta? Zarejestruj się"}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingVertical: 32,
  },
  header: { fontSize: 26, fontWeight: "700", marginBottom: 14 },

  card: {
    borderRadius: 18,
    padding: 18,
    gap: 10,
    elevation: 5,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    borderWidth: 1,
  },
  input: {
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 42,
    fontSize: 14,
    borderWidth: 1,
  },
  error: { color: "#d64545", fontSize: 13 },
  button: {
    height: 42,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 4,
  },
  buttonText: { fontSize: 14, fontWeight: "700" },
  switchText: { textAlign: "center", fontSize: 13, marginTop: 16 },
});
