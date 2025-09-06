// src/pages/Message.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import LeftSidebar from "../components/LeftSidebar.jsx";
import TopBar from "../components/TopBar.jsx";
import Bubble from "../components/Bubble.jsx";
import Composer from "../components/Composer.jsx";
import { getSocket } from "../lib/socket.js";

/* ---------- axios base + auth helper ---------- */
const BASE =
  "https://socialmediaback-production.up.railway.app" ||
  "http://localhost:3000";

const authHeaders = () => {
  const token = localStorage.getItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("") || "U";

const fmtTime = (isoOrTs) =>
  new Date(isoOrTs).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

const errText = (e) =>
  e?.response
    ? `${e.response.status}: ${
        e.response.data?.error || e.response.data?.message || "Server error"
      }`
    : e?.request
    ? "Network error: no response from server"
    : `Request error: ${e?.message || "Unknown error"}`;

const toChatRow = (friend) => {
  const name = friend.username || friend.email || "Unknown";
  return {
    id: friend._id, // friend's userId
    name,
    avatarText: initials(name),
    avatarUrl: friend?.profileImage?.url || null,
    online: Boolean(friend.isOnline),
    typing: false,
    lastActive: "—",
    unread: 0,
    lastMsgPreview: "",
    thread: [],
  };
};

const sortThreadAsc = (arr) =>
  [...arr].sort((a, b) => (a.ts || 0) - (b.ts || 0));
const lastTs = (c) =>
  c.thread.length ? c.thread[c.thread.length - 1].ts || 0 : 0;
const sortChatsByLatest = (arr) =>
  [...arr].sort((a, b) => lastTs(b) - lastTs(a));

function getMyIdFromToken() {
  try {
    // try both keys and strip "Bearer " if present
    let t = localStorage.getItem("authToken") || localStorage.getItem("token");
    if (!t) return null;
    t = t.replace(/^Bearer\s+/i, "");
    const [, payload] = t.split(".");
    if (!payload) return null;
    const parsed = JSON.parse(atob(payload));
    return String(parsed.id || parsed._id || parsed.userId || "");
  } catch {
    return null;
  }
}
/* ---------------------------------------------- */

export default function Message() {
  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [me, setMe] = useState({ id: null, name: "Me", avatarUrl: null });

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const scrollRef = useRef(null);
  const lastCountRef = useRef(0);

  const scrollToBottom = (behavior = "smooth") => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  };

  const meId = useMemo(getMyIdFromToken, []);
  const seenIds = useRef(new Set()); // dedupe message:new
  const deliveredSent = useRef(new Set()); // dedupe message:delivered emits
  const seenSent = useRef(new Set()); // dedupe message:seen emits
  const typingTimeouts = useRef(new Map()); // friendId -> timeout id

  // Ensure socket client is created/connected
  useEffect(() => {
    getSocket();
  }, []);

  // Load current user (for my avatar)
  useEffect(() => {
    (async () => {
      try {
        const { data } = await axios.get(`${BASE}/api/users/profile`, {
          headers: { ...authHeaders() },
        });
        const u = data?.user || data;
        setMe({
          id: u?._id || meId,
          name: u?.username || u?.email || "Me",
          avatarUrl: u?.profileImage?.url || null,
        });
      } catch {
        setMe((m) => ({ ...m, id: meId }));
      }
    })();
  }, [meId]);

  // Load friends + initial history
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setError("");
        const { data } = await axios.get(`${BASE}/api/friends`, {
          headers: { ...authHeaders() },
        });
        const friends = data?.friends || [];
        const friendRows = friends.map(toChatRow);
        if (!alive) return;

        setChats(friendRows);
        const firstId = friendRows[0]?.id || null;
        setActiveId(firstId);
        if (firstId)
          await loadHistory(firstId, friendRows, {
            afterLoadEmitReceipts: true,
          });
      } catch (e) {
        if (!alive) return;
        setError(`Failed to fetch friends. ${errText(e)}`);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // On connect/reconnect: refresh active chat so ticks reflect DB state
  useEffect(() => {
    const s = getSocket();
    const onConnect = async () => {
      if (activeId)
        await loadHistory(activeId, null, { afterLoadEmitReceipts: true });
    };
    s.on("connect", onConnect);
    s.on("reconnect", onConnect);
    return () => {
      s.off("connect", onConnect);
      s.off("reconnect", onConnect);
    };
  }, [activeId]);

  useEffect(() => {
    // instant on first paint for that chat
    requestAnimationFrame(() => scrollToBottom("auto"));
  }, [activeId]);

  const activeChat = useMemo(
    () => chats.find((c) => String(c.id) === String(activeId)),
    [chats, activeId]
  );

  useEffect(() => {
    const len = activeChat?.thread.length || 0;
    if (len !== lastCountRef.current) {
      lastCountRef.current = len;
      scrollToBottom("smooth");
    }
  }, [activeChat?.thread.length]);

  // When window focuses, mark open chat's incoming messages as seen
  useEffect(() => {
    const onFocus = () => {
      if (!activeId) return;
      const s = getSocket();
      const c = chats.find((x) => String(x.id) === String(activeId));
      if (!c) return;
      c.thread
        .filter((m) => m.sender === "them")
        .slice(-30)
        .forEach((m) => {
          if (!seenSent.current.has(m.id)) {
            seenSent.current.add(m.id);
            s.emit("message:seen", { messageId: m.id, to: activeId });
          }
        });
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [activeId, chats]);

  // Realtime listeners
  useEffect(() => {
    const s = getSocket();

    const ensureRow = (friendId) => {
      setChats((prev) => {
        if (prev.some((c) => String(c.id) === String(friendId))) return prev;
        return [
          {
            id: friendId,
            name: "Unknown",
            avatarText: "U",
            avatarUrl: null,
            online: false,
            typing: false,
            lastActive: "—",
            unread: 0,
            lastMsgPreview: "",
            thread: [],
          },
          ...prev,
        ];
      });
    };

    const onNew = (msg) => {
      if (!msg?._id || seenIds.current.has(String(msg._id))) return;
      seenIds.current.add(String(msg._id));

      const ts = Date.parse(msg.createdAt || Date.now());
      const iAmSender = meId && String(msg.sender) === String(meId);
      const friendId = iAmSender ? msg.receiver : msg.sender;

      ensureRow(friendId);

      setChats((prev) => {
        const next = prev.map((c) =>
          String(c.id) === String(friendId)
            ? {
                ...c,
                thread: sortThreadAsc([
                  ...c.thread,
                  {
                    id: msg._id,
                    sender: iAmSender ? "me" : "them",
                    text: msg.content,
                    time: fmtTime(ts),
                    ts,
                    status: iAmSender ? "sent" : undefined,
                  },
                ]),
                lastMsgPreview: msg.content,
                lastActive: fmtTime(ts),
                unread:
                  c.id === activeId || iAmSender ? 0 : (c.unread || 0) + 1,
              }
            : c
        );
        return sortChatsByLatest(next);
      });

      if (!iAmSender) {
        if (!deliveredSent.current.has(msg._id)) {
          deliveredSent.current.add(msg._id);
          s.emit("message:delivered", { messageId: msg._id, to: msg.sender });
        }
        if (
          String(activeId) === String(msg.sender) &&
          document.hasFocus() &&
          !seenSent.current.has(msg._id)
        ) {
          seenSent.current.add(msg._id);
          s.emit("message:seen", { messageId: msg._id, to: msg.sender });
        }
      }
    };

    const onTyping = ({ from, isTyping }) => {
      ensureRow(from);
      setChats((prev) =>
        prev.map((c) =>
          String(c.id) === String(from) ? { ...c, typing: !!isTyping } : c
        )
      );
      if (typingTimeouts.current.has(from))
        clearTimeout(typingTimeouts.current.get(from));
      typingTimeouts.current.set(
        from,
        setTimeout(() => {
          setChats((prev) =>
            prev.map((c) =>
              String(c.id) === String(from) ? { ...c, typing: false } : c
            )
          );
        }, 3000)
      );
    };

    const onDelivered = ({ messageId }) => {
      if (!messageId) return;
      setChats((prev) =>
        prev.map((c) => ({
          ...c,
          thread: c.thread.map((m) =>
            m.id === messageId && m.sender === "me" && m.status !== "seen"
              ? { ...m, status: "delivered" }
              : m
          ),
        }))
      );
    };

    const onSeen = ({ messageId }) => {
      if (!messageId) return;
      setChats((prev) =>
        prev.map((c) => ({
          ...c,
          thread: c.thread.map((m) =>
            m.id === messageId && m.sender === "me"
              ? { ...m, status: "seen" }
              : m
          ),
        }))
      );
    };

    s.on("message:new", onNew);
    s.on("typing", onTyping);
    s.on("message:delivered", onDelivered);
    s.on("message:seen", onSeen);

    return () => {
      s.off("message:new", onNew);
      s.off("typing", onTyping);
      s.off("message:delivered", onDelivered);
      s.off("message:seen", onSeen);
    };
  }, [meId, activeId]);

  // Load message history (and optionally emit receipts after load)
  const loadHistory = async (
    friendId,
    baseList = null,
    opts = { afterLoadEmitReceipts: false }
  ) => {
    try {
      const { data } = await axios.get(`${BASE}/api/messages/${friendId}`, {
        params: { page: 1, limit: 50 },
        headers: { ...authHeaders() },
      });

      const raws = data?.messages || [];
      const msgs = raws.map((m) => {
        const ts = Date.parse(m.createdAt || new Date().toISOString());
        const senderId = m?.sender?._id || m?.sender;
        const iAmSender = meId && String(senderId) === String(meId);
        const id = m._id;
        if (id) seenIds.current.add(String(id));
        let status = undefined;
        if (iAmSender) status = m.isRead ? "seen" : "delivered";
        return {
          id,
          sender: iAmSender ? "me" : "them",
          text: m.content ?? m.message ?? "",
          time: fmtTime(ts),
          ts,
          status,
        };
      });

      const ordered = sortThreadAsc(msgs);
      const last = ordered[ordered.length - 1];

      setChats((prev) => {
        const list = baseList || prev;
        const next = list.map((c) =>
          String(c.id) === String(friendId)
            ? {
                ...c,
                thread: ordered,
                unread: 0,
                lastMsgPreview: last ? last.text : c.lastMsgPreview,
                lastActive: last ? last.time : c.lastActive,
              }
            : c
        );
        return sortChatsByLatest(next);
      });

      if (opts.afterLoadEmitReceipts) {
        const s = getSocket();
        ordered
          .filter((m) => m.sender === "them")
          .slice(-30)
          .forEach((m) => {
            if (!deliveredSent.current.has(m.id)) {
              deliveredSent.current.add(m.id);
              s.emit("message:delivered", { messageId: m.id, to: friendId });
            }
            if (
              String(activeId) === String(friendId) &&
              document.hasFocus() &&
              !seenSent.current.has(m.id)
            ) {
              seenSent.current.add(m.id);
              s.emit("message:seen", { messageId: m.id, to: friendId });
            }
          });
      }
    } catch (e) {
      setError(`Failed to load chat history. ${errText(e)}`);
    }
  };

  // Switch chat
  const handleSelect = async (id) => {
    setActiveId(id);
    await loadHistory(id, null, { afterLoadEmitReceipts: true });
  };

  // Composer typing -> socket
  const handleTyping = (isTyping) => {
    if (!activeId) return;
    const s = getSocket();
    s.emit("typing", { to: activeId, isTyping });
  };

  // Send message: optimistic + (err,res) ack + ticks
  const pushMessage = async ({ text, file }) => {
    if (!activeId) return;
    const trimmed = (text || "").trim();
    if (!trimmed && !file) return;

    const ts = Date.now();
    const tmpId = "tmp_" + Math.random().toString(36).slice(2);

    // optimistic
    setChats((prev) =>
      sortChatsByLatest(
        prev.map((c) =>
          String(c.id) === String(activeId)
            ? {
                ...c,
                thread: sortThreadAsc([
                  ...c.thread,
                  {
                    id: tmpId,
                    temp: true,
                    sender: "me",
                    text: trimmed,
                    time: fmtTime(ts),
                    ts,
                    status: "sending",
                  },
                ]),
                lastMsgPreview: trimmed || c.lastMsgPreview,
                lastActive: fmtTime(ts),
                unread: 0,
              }
            : c
        )
      )
    );

    try {
      const s = getSocket();
      if (!s.connected) s.connect();

      s.timeout(8000).emit(
        "sendMessage",
        { receiverId: activeId, content: trimmed },
        (err, res) => {
          if (err || !res?.ok) {
            setError("Failed to send message.");
            // rollback
            setChats((prev) =>
              prev.map((c) =>
                String(c.id) === String(activeId)
                  ? { ...c, thread: c.thread.filter((m) => m.id !== tmpId) }
                  : c
              )
            );
            return;
          }

          const msg = res.message;
          const realTs = Date.parse(msg.createdAt || ts);
          seenIds.current.add(String(msg._id));

          // replace optimistic + mark "sent"
          setChats((prev) =>
            sortChatsByLatest(
              prev.map((c) =>
                String(c.id) === String(activeId)
                  ? {
                      ...c,
                      thread: sortThreadAsc(
                        c.thread.map((m) =>
                          m.id === tmpId
                            ? {
                                id: msg._id,
                                sender: "me",
                                text: msg.content,
                                time: fmtTime(realTs),
                                ts: realTs,
                                status: "sent",
                              }
                            : m
                        )
                      ),
                      lastMsgPreview: msg.content,
                      lastActive: fmtTime(realTs),
                    }
                  : c
              )
            )
          );
        }
      );
    } catch {
      setError("Failed to send via socket.");
      setChats((prev) =>
        prev.map((c) =>
          String(c.id) === String(activeId)
            ? { ...c, thread: c.thread.filter((m) => m.id !== tmpId) }
            : c
        )
      );
    }
  };

  if (loading) {
    return (
      <div className="h-screen grid place-items-center  text-slate-700  dark:text-slate-200">
        <p className="opacity-70">Loading your friends…</p>
      </div>
    );
  }

  const themAvatarUrl = activeChat?.avatarUrl || null;

  return (
    <div className="h-[90vh] overflow-hidden flex rounded-xl text-slate-900 dark:text-slate-100 shadow-lg ">
      <div className="hidden md:block h-full">
        <LeftSidebar
          chats={chats}
          activeId={activeId}
          onSelect={handleSelect}
          search={search}
          setSearch={setSearch}
        />
      </div>

      <main className="h-full flex-1 flex flex-col min-w-0 ">
        <TopBar
          name={activeChat?.name || "Messages"}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        {error ? (
          <div
            className="m-3 rounded-lg p-3 text-sm
                          bg-red-50 border border-red-200 text-red-700
                          dark:bg-red-400/10 dark:border-red-400/30 dark:text-red-400"
          >
            {error}
          </div>
        ) : null}

        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto custom-scroll px-3 sm:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4 pb-28"
        >
          {activeChat?.thread.map((m) => (
            <Bubble
              key={m.id}
              m={m}
              meAvatarUrl={me.avatarUrl}
              themAvatarUrl={themAvatarUrl}
              themName={activeChat?.name}
            />
          ))}
        </div>

        <Composer onSend={pushMessage} onTyping={handleTyping} />
      </main>

      {/* light/dark-aware scrollbars */}
      <style>{`
        .custom-scroll{ scrollbar-width: thin; scrollbar-color: rgba(0,0,0,.2) transparent; }
        .custom-scroll::-webkit-scrollbar{ width: 10px; height:10px; }
        .custom-scroll::-webkit-scrollbar-track{ background: transparent; }
        .custom-scroll::-webkit-scrollbar-thumb{ background: rgba(0,0,0,.2); border-radius: 9999px; }
        .dark .custom-scroll{ scrollbar-color: rgba(255,255,255,.15) transparent; }
        .dark .custom-scroll::-webkit-scrollbar-thumb{ background: rgba(255,255,255,.15); }
      `}</style>
    </div>
  );
}
