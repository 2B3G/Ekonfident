import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Android emulator: http://10.0.2.2:3000 — real phone: your computer's LAN IP
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://192.168.1.197:3000";

const STORAGE_KEY_USER = "auth:user";

const AuthContext = createContext(null);

async function post(path, body) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (e) {
    throw new Error("Brak połączenia z serwerem.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Błąd serwera");
  return data;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // { id, login }
  const [isAuthLoaded, setIsAuthLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY_USER);
        if (stored) setUser(JSON.parse(stored));
      } catch (e) {
        console.warn("Nie udało się wczytać użytkownika:", e);
      } finally {
        setIsAuthLoaded(true);
      }
    })();
  }, []);

  const saveUser = async (u) => {
    setUser(u);
    await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(u));
  };

  const login = async (loginName, password) => {
    await saveUser(await post("/login", { login: loginName, password }));
  };

  const register = async (loginName, password) => {
    await saveUser(await post("/register", { login: loginName, password }));
  };

  const logout = async () => {
    setUser(null);
    await AsyncStorage.removeItem(STORAGE_KEY_USER);
  };

  return (
    <AuthContext.Provider
      value={{ user, isAuthLoaded, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth musi być używany wewnątrz <AuthProvider>");
  return ctx;
}
