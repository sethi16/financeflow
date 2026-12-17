import { createContext, useContext, useEffect, useState } from "react";
import api, { tokens } from "../api/client.js";
import { setCurrency } from "../utils/format.js";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokens.access));

  // Keep the money formatter in sync with the user's chosen currency.
  const setUser = (next) => {
    setCurrency(next?.currency);
    setUserState(next);
  };

  useEffect(() => {
    if (!tokens.access) return;
    api.get("/auth/me/")
      .then((res) => setUser(res.data))
      .catch(() => tokens.clear())
      .finally(() => setLoading(false));
  }, []);

  async function login(username, password) {
    const { data } = await api.post("/auth/login/", { username, password });
    tokens.set(data);
    const me = await api.get("/auth/me/");
    setUser(me.data);
  }

  async function register(username, email, password) {
    await api.post("/auth/register/", { username, email, password });
    await login(username, password);
  }

  function logout() {
    tokens.clear();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
