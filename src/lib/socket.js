import { io } from "socket.io-client";

export function getSocket(
  url = "https://socialmediaback-production.up.railway.app" ||
    "http://localhost:3000"
) {
  if (!window.__SOCKET__) {
    const token = localStorage.getItem("authToken") || "";
    window.__SOCKET__ = io(url, {
      transports: ["websocket"],
      autoConnect: false,
      auth: { token }, // raw JWT, no "Bearer"
    });
    window.__SOCKET__.on("connect_error", (e) =>
      console.log("socket connect_error:", e?.message || e)
    );
    window.__SOCKET__.connect();
  } else {
    window.__SOCKET__.auth = { token: localStorage.getItem("authToken") || "" };
  }
  return window.__SOCKET__;
}
