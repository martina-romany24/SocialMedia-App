import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "{{url}}";
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "authToken";

const api = axios.create({
  baseURL: BASE_URL,
});

api.interceptors.request.use((config) => {
  const stored = localStorage.getItem(TOKEN_KEY);
  if (stored) {
    let token = stored;
    try {
      const parsed = JSON.parse(stored);
      if (typeof parsed === "string") token = parsed;
      else if (parsed?.token) token = parsed.token;
    } catch (_) {}
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const attach401Logout = (onLogout) => {
  const id = api.interceptors.response.use(
    (res) => res,
    (err) => {
      if (err?.response?.status === 401) onLogout?.();
      return Promise.reject(err);
    }
  );
  return id;
};

export default api;
