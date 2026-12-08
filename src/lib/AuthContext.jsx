import { createContext, useContext } from "react";

const AuthContext = createContext(null);
const GUEST_USER = { id: "guest-local", full_name: "" };

export function AuthProvider({ children }) {
  const value = {
    user: GUEST_USER,
    isAuthenticated: false,
    isLoadingAuth: false,
    authError: null,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
