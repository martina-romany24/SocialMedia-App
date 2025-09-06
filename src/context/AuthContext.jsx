/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import api, { attach401Logout } from "../utils/api";

const AuthContext = createContext();
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "authToken";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);  
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem(TOKEN_KEY);
    if (saved) setToken(saved);
    setLoading(false);
  }, []);

  useEffect(() => {
    attach401Logout(() => logout());
  }, []);

  const login = (newToken, userInfo = null) => {
    const t = newToken || "session"; 
    localStorage.setItem(TOKEN_KEY, t);
    setToken(t);
    if (userInfo) setUser(userInfo);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({ isAuthed: !!token, token, user, login, logout, api }),
    [token, user]
  );

  return (
    <AuthContext.Provider value={value}>
      {loading ? null : children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
