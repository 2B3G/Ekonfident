import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";

export default function Auth() {
  const { colors } = useTheme();
  const { login, register } = useAuth();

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
        style={styles.center}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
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
            style={inputStyle}
            placeholder="Login"
            placeholderTextColor={colors.placeholder}
            value={loginName}
            onChangeText={setLoginName}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextInput
            style={inputStyle}
            placeholder="Hasło"
            placeholderTextColor={colors.placeholder}
            value={password}
            onChangeText={setPassword}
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
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  center: { flex: 1, justifyContent: "center" },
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
