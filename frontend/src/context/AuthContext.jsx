import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

// Context ka kaam hai: logged in user ko poori app mein har page par available rakhna,
// taake har page ko alag se user dhoondna na paray.
const AuthContext = createContext(null);

// Yeh component poori app ko lapaitta hai aur user ki halat (state) sambhalta hai.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Page pehli dafa khulne par backend se poochta hai: kya main pehle se login hoon?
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

  // Signup ka function: backend ko data bhejta hai aur user ko login halat mein rakh deta hai.
  async function signup(formData) {
    const response = await api.post("/auth/register", formData);
    setUser(response.data.user);
    return response.data;
  }

  // Login ka function: email/password backend ko bhejta hai.
  async function login(formData) {
    const response = await api.post("/auth/login", formData);
    setUser(response.data.user);
    return response.data;
  }

  // Reset password ka function: email walay link ka token aur naya password
  // backend ko bhejta hai. Backend password badal kar login bhi kar deta hai,
  // is liye jawab wala user yahan bhi set kar dete hain.
  async function resetPassword(token, password) {
    const response = await api.put("/auth/reset-password/" + token, { password });
    setUser(response.data.user);
    return response.data;
  }

  // Logout ka function: backend cookie khatam karta hai, yahan user khaali kar dete hain.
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

// Yeh chota sa function har page mein user lene ko asaan banata hai: const { user } = useAuth();
export function useAuth() {
  return useContext(AuthContext);
}
