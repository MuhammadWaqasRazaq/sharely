import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

// The context's job is to make the logged-in user available on every page in the app,
// so each page doesn't have to look up the user separately.
const AuthContext = createContext(null);

// This component wraps the whole app and manages the user's (state).
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // When the page first opens, ask the backend: am I already logged in?
  useEffect(() => {
    async function checkLogin() {
      try {
        const response = await api.get("/auth/me");
        setUser(response.data.user);
      } catch (error) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    checkLogin();
  }, []);

  // Signup function: sends data to the backend and keeps the user in a logged-in state.
  async function signup(formData) {
    const response = await api.post("/auth/register", formData);
    setUser(response.data.user);
    return response.data;
  }

  // Login function: sends email/password to the backend.
  async function login(formData) {
    const response = await api.post("/auth/login", formData);
    setUser(response.data.user);
    return response.data;
  }

  // Reset password function: sends the token from the email link and the new
  // password to the backend. The backend changes the password and logs you in,
  // so we also set the returned user here.
  async function resetPassword(token, password) {
    const response = await api.put("/auth/reset-password/" + token, { password });
    setUser(response.data.user);
    return response.data;
  }

  // Logout function: the backend clears the cookie, here we clear the user.
  async function logout() {
    await api.post("/auth/logout");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, signup, login, logout, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

// This small function makes getting the user easy on every page: const { user } = useAuth();
export function useAuth() {
  return useContext(AuthContext);
}
