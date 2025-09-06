// src/pages/FriendProfile.jsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../utils/api";
import {
  MapPin,
  Calendar,
  Link as LinkIcon,
  ArrowLeft,
} from "lucide-react";

const FALLBACK_AVATAR =
  "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face";
const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1557683316-973673baf926?w=1200&h=400&fit=crop";

// ---------- helpers (formatting) ----------
const isPrintable = (s = "") => /^[\x09\x0A\x0D\x20-\x7E]+$/.test(s);
const isLikelyBase64 = (s = "") =>
  /^[A-Za-z0-9+/=]+$/.test(s) && s.length % 4 === 0;

function cleanLocation(raw) {
  if (!raw) return "";

  if (typeof raw === "object") {
    const parts = [
      raw.city || raw.town,
      raw.state || raw.region || raw.governorate,
      raw.country || raw.countryCode,
      raw.name || raw.label,
    ].filter(Boolean);
    if (parts.length) return parts.join(", ");
    try {
      const s = JSON.stringify(raw);
      if (s && s.length <= 60) return s;
    } catch {}
    return "";
  }

  let v = String(raw).trim();
  if (!v) return "";

  try {
    const d = decodeURIComponent(v);
    if (d && d !== v) v = d;
  } catch {}

  try {
    const obj = JSON.parse(v);
    if (obj && typeof obj === "object") {
      const parts = [
        obj.city || obj.town,
        obj.state || obj.region || obj.governorate,
        obj.country || obj.countryCode,
        obj.name || obj.label,
      ].filter(Boolean);
      if (parts.length) return parts.join(", ");
    }
  } catch {}

  if (isLikelyBase64(v)) {
    try {
      const b = atob(v);
      if (!b.startsWith("Salted__") && isPrintable(b)) return b.trim();
    } catch {}
  }

  if (v.length > 50 && !/\s/.test(v)) return "";
  return v;
}

export default function FriendProfile() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [friend, setFriend] = useState(null);
  const [pState, setPState] = useState({ loading: true, error: "" });

  const [posts, setPosts] = useState([]);
  const [postsState, setPostsState] = useState({ loading: false, error: "" });

  // tabs (About removed)
  const [activeTab, setActiveTab] = useState("Posts"); // Posts | Media

  const API_BASE = useMemo(
    () => import.meta.env.VITE_API_BASE_URL || "",
    []
  );

  const absolutize = (url = "") => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    const clean = url.replace(/^\/+/, "");
    return API_BASE ? `${API_BASE}/${clean}` : `/${clean}`;
  };

  const resolveImageUrl = (img, fallback = FALLBACK_AVATAR) => {
    if (!img) return fallback;
    if (typeof img === "string") return absolutize(img) || fallback;
    const u = img?.url || img?.secure_url;
    return u ? absolutize(u) : fallback;
  };

  const initials = useMemo(() => {
    const n = String(friend?.name || friend?.username || "U")
      .split(" ")
      .filter(Boolean)
      .map((w) => w[0]?.toUpperCase())
      .join("")
      .slice(0, 2);
    return n || "U";
  }, [friend?.name, friend?.username]);

  const buildFriendFromPayload = (payload) => {
    const u =
      payload?.user ||
      payload?.friend ||
      payload?.data?.user ||
      payload?.data?.friend ||
      payload?.data ||
      payload;
    if (!u) return null;

    const profileImage =
      resolveImageUrl(
        u.profileImage?.url ? u.profileImage : u.profileImage || u.avatar,
        FALLBACK_AVATAR
      ) || FALLBACK_AVATAR;

    const coverImage =
      resolveImageUrl(
        u.coverImage?.url ? u.coverImage : u.coverImage || u.cover,
        FALLBACK_COVER
      ) || FALLBACK_COVER;

    const locationRaw =
      u.location ??
      u.address ??
      u.city ??
      u.place ??
      u.loc ??
      (typeof u.profile?.location !== "undefined" ? u.profile.location : "");

    return {
      id: u._id || u.id || u.userId || id,
      name: u.username || u.name || u.fullName || "Unknown User",
      title: u.bio || "",
      location: cleanLocation(locationRaw),
      website: u.website || "",
      profileImage,
      coverImage,
      followers: Array.isArray(u.followers) ? u.followers.length : Number(u.followers) || 0,
      following: Array.isArray(u.following) ? u.following.length : Number(u.following) || 0,
      createdAt: u.createdAt || u.createAt || "",
    };
  };

  const formatJoined = (d) => {
    if (!d) return "";
    try {
      return `Joined ${new Date(d).toLocaleString(undefined, {
        month: "long",
        year: "numeric",
      })}`;
    } catch {
      return "";
    }
  };

  // ---------- fetchers ----------
  const fetchFriend = useCallback(async () => {
    setPState({ loading: true, error: "" });

    const tryUrls = [
      `/api/users/getUser/${id}`,
      `/api/users/profile/${id}`,
      `/api/friends/${id}`,
      `/api/users/${id}`,
      `/api/user/${id}`,
      `/api/users/get/${id}`,
    ];

    let dataUser = null;
    let lastErr = null;

    for (const u of tryUrls) {
      try {
        const { data } = await api.get(u);
        const mapped = buildFriendFromPayload(data);
        if (mapped && (mapped.id || mapped.name)) {
          dataUser = mapped;
          break;
        }
      } catch (e) {
        lastErr = e;
        if (e?.response?.status && e.response.status !== 404) break;
      }
    }

    if (!dataUser) {
      setPState({
        loading: false,
        error:
          lastErr?.response?.data?.message ||
          lastErr?.message ||
          "Friend not found or endpoint missing",
      });
    } else {
      setFriend(dataUser);
      setPState({ loading: false, error: "" });
    }
  }, [id]);

  const fetchFriendPosts = useCallback(async () => {
    setPostsState({ loading: true, error: "" });
    try {
      const { data } = await api.get(`/api/posts/user/${id}`);
      const raw = data?.posts || data?.data?.posts || data?.data || data || [];
      const list = Array.isArray(raw) ? raw : [];
      setPosts(list);
      setPostsState({ loading: false, error: "" });
    } catch (err) {
      setPosts([]);
      setPostsState({
        loading: false,
        error:
          err?.response?.data?.message ||
          err?.message ||
          "Failed to load posts",
      });
    }
  }, [id]);

  useEffect(() => {
    fetchFriend();
    fetchFriendPosts();
  }, [fetchFriend, fetchFriendPosts]);

  // ---------- render ----------
  if (pState.loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center px-4">
        <div className="animate-pulse text-gray-500">Loading friend profile…</div>
      </div>
    );
  }

  if (!friend) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center px-4">
        <div className="max-w-xl w-full bg-red-50 border border-red-200 text-red-700 rounded-xl p-4">
          <div className="font-semibold mb-1">Failed to load profile</div>
          <div className="text-sm">{pState.error || "Unknown error"}</div>
          <div className="mt-4">
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 w-full sm:w-auto rounded-lg bg-orange-500 text-white text-sm font-medium shadow hover:bg-orange-600"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  const joinedText = formatJoined(friend.createdAt);

  return (
    <div className="min-h-0 h-full bg-gray-50 w-full pb-16">
      {/* Cover */}
      <div
        className="mx-auto rounded-2xl relative h-40 sm:h-52 md:h-64 lg:h-72 overflow-hidden bg-cover bg-center max-w-3xl md:max-w-4xl xl:max-w-5xl"
        style={{ backgroundImage: `url(${friend.coverImage || FALLBACK_COVER})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-orange-300/60 via-orange-200/60 to-pink-200/60" />
      </div>

      {/* Card */}
      <div className="mx-auto relative -mt-20 sm:-mt-24 px-3 xs:px-4 sm:px-6 w-full max-w-3xl md:max-w-4xl xl:max-w-5xl">
        <div className="bg-white rounded-2xl shadow-lg overflow-visible">
          <div className="px-3 xs:px-4 sm:px-6 md:px-8 pt-14 sm:pt-16 pb-6 relative">
            {/* Avatar */}
            <div className="absolute -top-10 sm:-top-12 left-3 xs:left-4 sm:left-8 z-20">
              <div className="w-14 h-14 xs:w-16 xs:h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full ring-4 ring-white shadow-lg overflow-hidden bg-gray-100 grid place-items-center">
                {friend.profileImage ? (
                  <img
                    src={friend.profileImage}
                    alt={friend.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-base xs:text-lg sm:text-xl font-bold text-slate-700">
                    {initials}
                  </span>
                )}
              </div>
            </div>

            {/* top actions (stack on mobile) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 mb-4">
              <button
                onClick={() => navigate(-1)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-orange-500 text-white text-sm font-medium shadow hover:bg-orange-600 w-full sm:w-auto"
                title="Back"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            </div>

            {/* Info */}
            <div className="mb-6">
              <h2 className="text-[20px] sm:text-2xl md:text-3xl font-extrabold text-gray-900 mb-1.5 sm:mb-2 leading-tight">
                {friend.name}
              </h2>
              {friend.title && (
                <p className="text-gray-600 text-sm sm:text-base">{friend.title}</p>
              )}

              <div className="flex flex-wrap gap-3 sm:gap-4 text-xs sm:text-sm text-gray-600 mt-3">
                {friend.location && (
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span className="break-all">{friend.location}</span>
                  </div>
                )}
                {joinedText && (
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 shrink-0" />
                    <span>{joinedText}</span>
                  </div>
                )}
                {friend.website && (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <LinkIcon className="w-4 h-4 shrink-0" />
                    <a
                      href={
                        friend.website.startsWith("http")
                          ? friend.website
                          : `https://${friend.website}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="text-orange-600 hover:underline break-all"
                    >
                      {friend.website}
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* stats (1 col on mobile, 3 on >=sm) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6 pb-6 border-b border-gray-100 text-center">
              <div className="bg-white rounded-xl p-3 sm:p-0">
                <div className="text-base sm:text-xl font-bold">
                  {posts.length.toLocaleString()}
                </div>
                <div className="text-gray-500 text-xs sm:text-sm">Posts</div>
              </div>
              <div className="bg-white rounded-xl p-3 sm:p-0">
                <div className="text-base sm:text-xl font-bold">
                  {friend.followers.toLocaleString()}
                </div>
                <div className="text-gray-500 text-xs sm:text-sm">Followers</div>
              </div>
              <div className="bg-white rounded-xl p-3 sm:p-0">
                <div className="text-base sm:text-xl font-bold">
                  {friend.following.toLocaleString()}
                </div>
                <div className="text-gray-500 text-xs sm:text-sm">Following</div>
              </div>
            </div>

            {/* tabs (horizontal scroll on small screens) */}
            <div className="mt-6">
              <div className="rounded-2xl p-1 w-full overflow-x-auto no-scrollbar">
                <div className="flex items-center gap-1 whitespace-nowrap min-w-full">
                  {["Posts", "Media"].map((tab) => {
                    const active = activeTab === tab;
                    return (
                      <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={[
                          "min-w-[120px] sm:min-w-0 flex-1 text-sm font-semibold px-3 sm:px-6 py-2 sm:py-2.5 rounded-xl transition-all",
                          active
                            ? "bg-white text-slate-900 shadow-sm border border-gray-100"
                            : "text-slate-600 hover:text-slate-800",
                        ].join(" ")}
                        type="button"
                      >
                        {tab}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* content */}
        <div className="mt-6 px-1 sm:px-0">
          {activeTab === "Posts" && (
            <div className="space-y-3 sm:space-y-4">
              {postsState.loading && (
                <div className="bg-white rounded-xl shadow p-4 sm:p-6 text-gray-500">
                  Loading posts…
                </div>
              )}
              {postsState.error && (
                <div className="bg-white rounded-xl shadow p-4 sm:p-6 text-red-600">
                  {postsState.error}
                </div>
              )}
              {!postsState.loading && !postsState.error && posts.length === 0 && (
                <div className="bg-white rounded-xl shadow p-4 sm:p-6 text-gray-500">
                  No posts yet.
                </div>
              )}

              {!postsState.loading &&
                !postsState.error &&
                posts.length > 0 &&
                posts.map((p) => (
                  <article
                    key={p._id || p.id}
                    className="bg-white rounded-2xl shadow border border-gray-100 p-3 sm:p-5"
                  >
                    <header className="flex items-center gap-3 mb-2 sm:mb-3">
                      <img
                        src={friend.profileImage}
                        alt={friend.name}
                        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 truncate">
                          {friend.name}
                        </p>
                        <p className="text-[11px] sm:text-xs text-gray-500">
                          {p.createdAt
                            ? new Date(p.createdAt).toLocaleString()
                            : ""}
                        </p>
                      </div>
                    </header>

                    {p.content && (
                      <p className="text-sm sm:text-base text-gray-800 whitespace-pre-wrap">
                        {p.content}
                      </p>
                    )}

                    {/* simple media preview */}
                    {Array.isArray(p.images) && p.images.length > 0 && (
                      <div className="mt-2 sm:mt-3">
                        <img
                          src={absolutize(p.images[0]?.url || p.images[0])}
                          alt=""
                          className="w-full rounded-lg sm:rounded-xl object-cover max-h-[360px] sm:max-h-[420px]"
                        />
                      </div>
                    )}
                    {Array.isArray(p.videos) && p.videos.length > 0 && (
                      <div className="mt-2 sm:mt-3">
                        <video
                          controls
                          className="w-full rounded-lg sm:rounded-xl max-h-[360px] sm:max-h-[420px]"
                          src={absolutize(p.videos[0]?.url || p.videos[0])}
                        />
                      </div>
                    )}
                  </article>
                ))}
            </div>
          )}

          {activeTab === "Media" && (
            <div className="bg-white rounded-xl shadow-md p-4 sm:p-6">
              <p className="text-sm text-slate-600">Media will appear here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
