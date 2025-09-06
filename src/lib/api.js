// import axios from "axios";

// const api = axios.create({
//   baseURL: "http://localhost:3000",
//   headers: { "Content-Type": "application/json" },
// });

// api.interceptors.request.use((config) => {
//   const token =
//     "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4YTMxMWJjNDc0YWE3YmM5NjU4MzgwNSIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc1NTg5MDk4OCwiZXhwIjoxNzU1ODk4MTg4fQ.BIHLHlV1kw0TYpkiTsccOvkHoHAP8eN4CD9j1Mtz5A8";

//   if (token) config.headers.Authorization = `${token}`;
//   return config;
// });

// export default api;

// src/lib/api.js
// import axios from "axios";

// // Works in Vite and CRA:
// const BASE = "http://localhost:3000";

// const api = axios.create({
//   baseURL: BASE,

//   headers: { "Content-Type": "application/json" , Authorization : localStorage.getItem("token") ? `Bearer ${localStorage.getItem("token")}` : "" },
// });

// api.interceptors.request.use((config) => {
//   const token = localStorage.getItem("token"); // RAW JWT string
//   if (token) config.headers.Authorization = `Bearer ${token}`;
//   return config;
// });

// export default api;
