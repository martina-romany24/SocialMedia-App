import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import {
  MapPin,
  Calendar,
  Link as LinkIcon,
  Edit,
  Plus,
  Image as ImageIcon,
  Video as VideoIcon,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import PostCard from "../../components/PostCard/PostCard";
import { useTranslation } from "react-i18next";

const FALLBACK_AVATAR =
  "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face";
const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1557683316-973673baf926?w=1200&h=400&fit=crop";

const REFRESH_EVENT = "savedposts:changed";
const LS_SAVED_IDS = "savedPostIds";
const LS_FOLLOWERS_EP = "followersEndpoint";

export default function Profile() {
  const { t, i18n } = useTranslation();
  const dir = i18n.language === "ar" ? "rtl" : "ltr";
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [pState, setPState] = useState({ loading: true, error: "" });

  // posts
  const [myPosts, setMyPosts] = useState([]);
  const [postsState, setPostsState] = useState({ loading: false, error: "" });

  // friends
  const [friends, setFriends] = useState([]);
  const [friendsState, setFriendsState] = useState({
    loading: false,
    error: "",
  });

  // followers (NEW)
  const [followers, setFollowers] = useState([]);
  const [followersState, setFollowersState] = useState({
    loading: false,
    error: "",
  });

  const [showComposer, setShowComposer] = useState(false);
  const [content, setContent] = useState("");
  const [mood, setMood] = useState("");
  const [location, setLocation] = useState("");
  const [images, setImages] = useState([]);
  const [videos, setVideos] = useState([]);
  const [posting, setPosting] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [formErrorBanner, setFormErrorBanner] = useState("");

  const [activeTab, setActiveTab] = useState("Posts");

  // comments state
  const [openComments, setOpenComments] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [localComments, setLocalComments] = useState({});

  // --- menu & edit/delete state ---
  const [menuFor, setMenuFor] = useState(null);
  const [editFor, setEditFor] = useState(null);
  const [editText, setEditText] = useState("");
  const [busy, setBusy] = useState({ patch: false, del: false });

  const toggleMenu = (postId) =>
    setMenuFor((prev) => (prev === postId ? null : postId));

  const startEditPost = (post) => {
    setEditFor(post);
    setEditText(post.content || "");
    setMenuFor(null);
  };

  const submitEditPost = async () => {
    if (!editFor) return;
    const id = editFor.id;
    const body = { content: editText.trim() };
    if (!body.content) return;

    setBusy((b) => ({ ...b, patch: true }));
    try {
      await toast.promise(api.patch(`/api/posts/${id}`, body), {
        loading: "Updating post...",
        success: "Post updated",
        error: (err) =>
          err?.response?.data?.message ||
          err?.message ||
          "Failed to update post",
      });

      setMyPosts((ps) =>
        ps.map((p) => (p.id === id ? { ...p, content: body.content } : p))
      );
      setEditFor(null);
      setEditText("");
    } finally {
      setBusy((b) => ({ ...b, patch: false }));
    }
  };

  const confirmAndDelete = (post) => {
    toast(
      (t) => (
        <div className="flex flex-col gap-3">
          <span>Delete this post?</span>
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => toast.dismiss(t.id)}
              className="px-3 py-1 text-sm border rounded-lg"
            >
              Cancel
            </button>
            <button
              onClick={async () => {
                const id = post.id;
                setBusy((b) => ({ ...b, del: true }));
                setMenuFor(null);
                toast.dismiss(t.id);
                try {
                  await toast.promise(api.delete(`/api/posts/${id}`), {
                    loading: "Deleting...",
                    success: "Post deleted",
                    error: (err) =>
                      err?.response?.data?.message ||
                      err?.message ||
                      "Failed to delete post",
                  });
                  setMyPosts((ps) => ps.filter((p) => p.id !== id));
                } finally {
                  setBusy((b) => ({ ...b, del: false }));
                }
              }}
              className="px-3 py-1 text-sm bg-red-600 text-white rounded-lg"
            >
              Delete
            </button>
          </div>
        </div>
      ),
      { duration: 5000 }
    );
  };

  const toggleComments = (postId) =>
    setOpenComments((prev) => ({ ...prev, [postId]: !prev[postId] }));

  const handleAddComment = async (postId) => {
    const text = (commentInputs[postId] || "").trim();
    if (!text) return;

    setLocalComments((prev) => ({
      ...prev,
      [postId]: [
        ...(prev[postId] || []),
        {
          id: crypto.randomUUID?.() || String(Math.random()),
          author: profile?.name || "You",
          avatar: profile?.profileImage || FALLBACK_AVATAR,
          text,
          time: "Just now",
        },
      ],
    }));
    setCommentInputs((p) => ({ ...p, [postId]: "" }));

    setMyPosts((ps) =>
      ps.map((p) =>
        p.id === postId ? { ...p, comments: (p.comments || 0) + 1 } : p
      )
    );
  };

  const API_BASE = useMemo(
    () => import.meta.env.VITE_API_BASE_URL || "{{url}}",
    []
  );

  const absolutize = (url) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    const clean = url.replace(/^\/+/, "");
    return `${API_BASE}/${clean}`;
  };

  // ---------- Media helpers ----------
  const MEDIA_BASE = useMemo(
    () => import.meta.env.VITE_MEDIA_BASE_URL || "",
    []
  );

  const buildUrlFromPublicId = (
    publicId,
    { transform, ext, kind = "image" } = {}
  ) => {
    if (!publicId || !MEDIA_BASE) return "";
    const defaultTransform = `${kind}/upload`;
    const usedTransform = transform || defaultTransform;

    const hasExt = /\.[a-z0-9]+$/i.test(publicId);
    const finalExt = ext || (kind === "video" ? "mp4" : "jpg");
    const finalId = hasExt ? publicId : `${publicId}.${finalExt}`;

    return `${MEDIA_BASE}/${usedTransform}/${finalId}`;
  };

  const resolveImageUrl = (img, fallback, opts = {}) => {
    if (!img) return fallback;
    if (typeof img === "string") return absolutize(img) || fallback;
    const url = img?.url || img?.secure_url;
    if (url) return absolutize(url) || fallback;
    const pub = img?.public_id || img?.publicId || img?.publicID;
    const built = buildUrlFromPublicId(pub, { ...opts, kind: "image" });
    return built || fallback;
  };

  const resolveVideoUrl = (v, fallback, opts = {}) => {
    if (!v) return fallback;
    if (typeof v === "string") return absolutize(v) || fallback;
    const url = v?.url || v?.secure_url;
    if (url) return absolutize(url) || fallback;
    const pub = v?.public_id || v?.publicId || v?.publicID;
    const built = buildUrlFromPublicId(pub, { ...opts, kind: "video" });
    return built || fallback;
  };

  const isVideoUrl = (u = "") =>
    /\.(mp4|webm|ogg|mov|m4v)$/i.test((u.split("?")[0] || "").toLowerCase());
  const isImageUrl = (u = "") =>
    /\.(png|jpg|jpeg|gif|webp|avif)$/i.test(
      (u.split("?")[0] || "").toLowerCase()
    );

  const formatDateTime = (d) => {
    try {
      const dt = new Date(d);
      return new Intl.DateTimeFormat(undefined, {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }).format(dt);
    } catch {
      return "Just now";
    }
  };

  const pickFirstMedia = (p) => {
    const media = Array.isArray(p.media) ? p.media : [];
    const mapped = media
      .map((m) => {
        const typeHint = (m?.type || m?.mimetype || "").toLowerCase();
        const isVid =
          typeHint.startsWith("video") ||
          isVideoUrl(m?.url || m?.path || m?.public_id || "");
        const url = isVid ? resolveVideoUrl(m, "") : resolveImageUrl(m, "");
        return { type: isVid ? "video" : "image", url };
      })
      .filter((x) => x.url);

    const fromImgs = (Array.isArray(p.images) ? p.images : [])
      .map((u) => resolveImageUrl(u, ""))
      .filter(Boolean)
      .map((url) => ({ type: "image", url }));

    const fromVids = (Array.isArray(p.videos) ? p.videos : [])
      .map((u) => resolveVideoUrl(u, ""))
      .filter(Boolean)
      .map((url) => ({ type: "video", url }));

    const singles = []
      .concat(
        p.imageUrl
          ? [{ type: "image", url: resolveImageUrl(p.imageUrl, "") }]
          : []
      )
      .concat(
        p.videoUrl
          ? [{ type: "video", url: resolveVideoUrl(p.videoUrl, "") }]
          : []
      );

    const all = [...mapped, ...fromImgs, ...fromVids, ...singles];

    const firstImage = all.find((m) => m.type === "image")?.url || "";
    const firstVideo = all.find((m) => m.type === "video")?.url || "";

    if (!firstImage && !firstVideo && typeof p.media === "string") {
      const u = absolutize(p.media);
      if (isVideoUrl(u)) return { firstImage: "", firstVideo: u };
      if (isImageUrl(u)) return { firstImage: u, firstVideo: "" };
    }

    return { firstImage, firstVideo };
  };

  const normalizePost = (p) => {
    if (!p || typeof p !== "object") return null;
    const { firstImage, firstVideo } = pickFirstMedia(p);

    const created =
      p.createdAt ?? p.createAt ?? p.created_at ?? p.created ?? Date.now();

    const status = p.status || p.postStatus || p.state || "";

    return {
      id: p._id || p.id || crypto.randomUUID?.() || String(Math.random()),
      content: p.content || p.text || p.body || "",
      createdAt: created,
      timeAgo: created ? formatDateTime(created) : "Just now",
      likes:
        Number(p.likesCount ?? (Array.isArray(p.likes) ? p.likes.length : 0)) ||
        0,
      comments:
        Number(
          p.commentsCount ?? (Array.isArray(p.comments) ? p.comments.length : 0)
        ) || 0,
      shares: Number(p.sharedCount ?? p.shares) || 0,
      saves: Number(p.savesCount ?? p.saves) || 0,
      liked: Boolean(p.liked),
      shared: Boolean(p.shared),
      saved: Boolean(p.saved),
      image: firstImage,
      video: firstVideo,
      author: p.author || p.user || null,
      location: p.location || p.place || p.city || "",
      mood: p.mood || "",
      status,
    };
  };

  // ===== saved posts state & hydration =====
  const [savedIds, setSavedIds] = useState(() => {
    try {
      const arr = JSON.parse(localStorage.getItem(LS_SAVED_IDS) || "[]");
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  });
  const [savedMap, setSavedMap] = useState({});

  useEffect(() => {
    try {
      localStorage.setItem(LS_SAVED_IDS, JSON.stringify(Array.from(savedIds)));
    } catch { /* empty */ }
  }, [savedIds]);

  const hydrateSaved = useCallback(async () => {
    try {
      const { data } = await api.get("/api/savedPosts/?limit=1000");
      const rows = data?.savedPosts || data?.data?.savedPosts || [];

      const ids = new Set();
      const map = {};

      rows.forEach((row) => {
        const pid = row?.post?._id || row?.postId;
        const sid = row?._id || row?.id;
        if (pid) ids.add(String(pid));
        if (pid && sid) map[String(pid)] = String(sid);
      });

      setSavedIds(ids);
      setSavedMap(map);
    } catch (err) {
      try {
        const arr = JSON.parse(localStorage.getItem(LS_SAVED_IDS) || "[]");
        setSavedIds(new Set(Array.isArray(arr) ? arr : []));
      } catch { /* empty */ }
      console.warn("Failed to hydrate saved posts", err);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setPState({ loading: true, error: "" });

      let loginUser = null;
      try {
        const raw = localStorage.getItem("auth_user");
        loginUser = raw ? JSON.parse(raw) : null;
      } catch { /* empty */ }

      const loginCreatedAt = loginUser?.createdAt;

      try {
        const { data } = await api.get("/api/users/profile");
        const user = data?.user || data?.data?.user || loginUser || {};
        console.log("user profile data", data);
        if (!cancelled) {
          setProfile(buildProfileFromUser(user, loginCreatedAt));
          setPState({ loading: false, error: "" });
        }
      } catch (err) {
        if (loginUser && !cancelled) {
          setProfile(buildProfileFromUser(loginUser, loginCreatedAt));
          setPState({ loading: false, error: "" });
        } else if (!cancelled) {
          setPState({
            loading: false,
            error:
              err?.response?.data?.message ||
              err?.message ||
              "Failed to load profile",
          });
        }
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [API_BASE]);

  useEffect(() => {
    hydrateSaved();
  }, [hydrateSaved]);

  const fetchMyPosts = useCallback(async () => {
    setPostsState({ loading: true, error: "" });
    try {
      const { data } = await api.get("/api/posts/my/posts");
      const raw = data?.posts || data?.data?.posts || data?.data || data || [];
      const list = Array.isArray(raw)
        ? raw.map(normalizePost).filter(Boolean)
        : [];

      const listWithSaved = list.map((p) => ({
        ...p,
        saved: savedIds.has(String(p.id)),
      }));

      const total = data?.pagination?.totalPosts ?? listWithSaved.length;

      setMyPosts(listWithSaved);
      setPostsState({ loading: false, error: "" });
      setProfile((prev) => (prev ? { ...prev, posts: total } : prev));
    } catch (err) {
      setPostsState({
        loading: false,
        error:
          err?.response?.data?.message ||
          err?.message ||
          "Failed to load posts",
      });
      toast.error(
        err?.response?.data?.message || err?.message || "Failed to load posts"
      );
    }
  }, [savedIds]);

  // map a backend user-ish object to a small card item
  const toCardItem = (u) => {
    // If backend only gave us an ID (string), show a placeholder until hydrated
    if (typeof u === "string") {
      return { id: u, name: "User", avatar: FALLBACK_AVATAR, bio: "" };
    }

    const src = u?.user || u?.follower || u?.account || u || {};
    const id = src?._id || src?.id || String(Math.random());
    const name = src?.username || src?.name || src?.fullName || "User";

    const picObj = src?.avatar || src?.profileImage;
    const avatar =
      (typeof picObj === "string" ? picObj : picObj?.url) || FALLBACK_AVATAR;

    const bio = src?.bio || src?.status || "";
    return { id, name, avatar, bio };
  };

  // load friends
  const fetchFriends = useCallback(async () => {
    setFriendsState({ loading: true, error: "" });
    try {
      const { data } = await api.get("/api/friends/");
      const raw =
        data?.friends || data?.data?.friends || data?.data || data || [];
      const list = Array.isArray(raw) ? raw.map(toCardItem) : [];
      setFriends(list);
      setFriendsState({ loading: false, error: "" });
    } catch (err) {
      setFriendsState({
        loading: false,
        error:
          err?.response?.data?.message ||
          err?.message ||
          "Failed to load friends",
      });
      toast.error(
        err?.response?.data?.message || err?.message || "Failed to load friends"
      );
    }
  }, []);

  const fetchUsersByIds = useCallback(async (ids = []) => {
    const unique = [...new Set(ids.filter(Boolean).map(String))];
    if (!unique.length) return [];

    // Simple and reliable: fetch each user
    const results = await Promise.all(
      unique.map((id) =>
        api
          .get(`/api/users/getUser/${id}`)
          .then((res) => res?.data?.user || res?.data || null)
          .catch(() => null)
      )
    );
    return results.filter(Boolean);
  }, []);

  // NEW: load followers when Followers tab is opened
  const fetchFollowers = useCallback(async () => {
    setFollowersState({ loading: true, error: "" });

    try {
      const idsFromProfile = Array.isArray(profile?.followerIds)
        ? profile.followerIds
        : [];

      if (idsFromProfile.length) {
        // hydrate the IDs to full user objects
        const users = await fetchUsersByIds(idsFromProfile);
        setFollowers(users.map(toCardItem));
        setFollowersState({ loading: false, error: "" });
        return;
      }

      // Fallback: nothing to hydrate → empty list
      setFollowers([]);
      setFollowersState({ loading: false, error: "" });
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to load followers";
      setFollowersState({ loading: false, error: msg });
      toast.error(msg);
    }
  }, [profile?.followerIds, fetchUsersByIds]);

  // show correct tab data
  useEffect(() => {
    if (activeTab === "Posts") fetchMyPosts();
    if (activeTab === "Friends") fetchFriends();
    if (activeTab === "Followers") fetchFollowers();
  }, [activeTab, fetchMyPosts, fetchFriends, fetchFollowers]);

  // also prefetch friends once so the count in stats is correct even before opening the tab
  useEffect(() => {
    fetchFriends();
  }, [fetchFriends]);

  // sync myPosts whenever savedIds change
  useEffect(() => {
    if (!myPosts?.length) return;
    setMyPosts((ps) =>
      ps.map((p) => ({ ...p, saved: savedIds.has(String(p.id)) }))
    );
  }, [savedIds]); // eslint-disable-line react-hooks/exhaustive-deps

  // file handlers
  const onPickImages = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setImages((p) => [...p, ...files]);
    e.target.value = "";
  };
  const onPickVideos = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setVideos((p) => [...p, ...files]);
    e.target.value = "";
  };
  const removeImageAt = (i) =>
    setImages((p) => p.filter((_, idx) => idx !== i));
  const removeVideoAt = (i) =>
    setVideos((p) => p.filter((_, idx) => idx !== i));

  // create post
  const handleCreatePost = async () => {
    setFormErrors({});
    setFormErrorBanner("");

    const errs = {};
    if (!content.trim()) errs.content = "Content is required";
    if (images.some((f) => !f.type.startsWith("image/")))
      errs.image = "Only images allowed";
    if (videos.some((f) => !f.type.startsWith("video/")))
      errs.video = "Only videos allowed";
    if (Object.keys(errs).length) {
      setFormErrors(errs);
      setFormErrorBanner("Please fix the fields.");
      toast.error("Please fix the fields.");
      return;
    }

    setPosting(true);
    try {
      const fd = new FormData();
      fd.append("content", content.trim());
      if (mood) fd.append("mood", mood);
      if (location) fd.append("location", location);
      images.forEach((f) => fd.append("image", f));
      videos.forEach((f) => fd.append("video", f));

      await toast.promise(
        api.post("/api/posts/", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        }),
        {
          loading: "Sharing post...",
          success: "Post shared",
          error: (err) =>
            err?.response?.data?.message ||
            err?.message ||
            "Failed to create post",
        }
      );

      await fetchMyPosts();

      setContent("");
      setMood("");
      setLocation("");
      setImages([]);
      setVideos([]);
      setShowComposer(false);
    } finally {
      setPosting(false);
    }
  };

  if (pState.loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="animate-pulse text-gray-500">{t("loading_profile", "Loading profile…")}</div>
      </div>
    );
  }

  if (!profile && pState.error) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center px-4">
        <div className="max-w-xl w/full bg-red-50 border border-red-200 text-red-700 rounded-xl p-4">
          <div className="font-semibold mb-1">{t("failed_to_load_profile", "Failed to load profile")}</div>
          <div className="text-sm">{pState.error}</div>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const {
    name,
    title,
    status,
    location: userLocation,
    website,
    profileImage,
    coverImage,
    posts: postsCount,
    joinedText,
  } = profile;

  // computed counts
  const friendsCount = friends.length;
  const followersCount =
    typeof profile?.followers === "number"
      ? profile.followers
      : Array.isArray(profile?.followerIds)
      ? profile.followerIds.length
      : followers.length;

  // ======== LIKE / SHARE / SAVE =========
  const toggleLike = (postId) =>
    setMyPosts((ps) =>
      ps.map((p) =>
        p.id === postId
          ? {
              ...p,
              liked: !p.liked,
              likes: p.liked ? p.likes - 1 : p.likes + 1,
            }
          : p
      )
    );

  const toggleShare = (postId) =>
    setMyPosts((ps) =>
      ps.map((p) =>
        p.id === postId
          ? {
              ...p,
              shared: !p.shared,
              shares: p.shared ? Math.max(0, p.shares - 1) : p.shares + 1,
            }
          : p
      )
    );

  const toggleSave = async (postId) => {
    const pid = String(postId);
    const currentlySaved = savedIds.has(pid);

    // optimistic UI
    setMyPosts((ps) =>
      ps.map((p) =>
        p.id === pid
          ? {
              ...p,
              saved: !currentlySaved,
              saves: (p.saves || 0) + (currentlySaved ? -1 : 1),
            }
          : p
      )
    );
    setSavedIds((prev) => {
      const s = new Set(prev);
      if (currentlySaved) s.delete(pid);
      else s.add(pid);
      return s;
    });

    try {
      if (currentlySaved) {
        const savedId = savedMap[pid];

        const tryDelete = async (url) => api.delete(url);

        let ok = false;
        let lastErr = null;

        if (savedId) {
          try {
            await tryDelete(`/api/savedPosts/${savedId}`);
            ok = true;
          } catch (e) {
            lastErr = e;
          }
        }

        if (!ok) {
          try {
            await tryDelete(`/api/savedPosts/${pid}`);
            ok = true;
          } catch (e) {
            lastErr = e;
          }
        }

        if (!ok && savedId) {
          try {
            await tryDelete(
              `/api/savedPosts?id=${encodeURIComponent(savedId)}`
            );
            ok = true;
          } catch (e) {
            lastErr = e;
          }
        }

        if (!ok) throw lastErr || new Error("Unsave failed");

        if (savedId) {
          setSavedMap((m) => {
            const c = { ...m };
            delete c[pid];
            return c;
          });
        }

        toast.success("Removed from saved");
        try {
          window.dispatchEvent(
            new CustomEvent(REFRESH_EVENT, {
              detail: { postId: pid, action: "unsave" },
            })
          );
        } catch { /* empty */ }
      } else {
        const res = await api.post(`/api/savedPosts/${pid}`);
        const data = res?.data || {};
        const savedRec =
          data?.savedPost || data?.data?.savedPost || data?.data || data;
        const newSavedId = savedRec?._id || savedRec?.id;
        if (newSavedId) {
          setSavedMap((m) => ({ ...m, [pid]: String(newSavedId) }));
        }

        toast.success("Saved");
        try {
          window.dispatchEvent(
            new CustomEvent(REFRESH_EVENT, {
              detail: { postId: pid, action: "save" },
            })
          );
        } catch { /* empty */ }
      }
    } catch (err) {
      // rollback
      setMyPosts((ps) =>
        ps.map((p) =>
          p.id === pid
            ? {
                ...p,
                saved: currentlySaved,
                saves: (p.saves || 0) + (currentlySaved ? 1 : -1),
              }
            : p
        )
      );
      setSavedIds((prev) => {
        const s = new Set(prev);
        if (currentlySaved) s.add(pid);
        else s.delete(pid);
        return s;
      });
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to update saved state"
      );
    }
  };

  return (
  <div className="min-h-0 h-full w-full pb-24 " dir={dir}>
      {/* Cover */}
      <div
        className="mx-auto rounded-2xl relative h-40 sm:h-48 md:h-56 lg:h-64 overflow-hidden bg-cover bg-center max-w-3xl md:max-w-4xl xl:max-w-full "
        style={{ backgroundImage: `url(${coverImage})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-orange-300/60 via-orange-200/60 to-pink-200/60" />
      </div>

      {/* Card */}
      <div className="mx-auto relative -mt-20 sm:-mt-24 px-3 sm:px-6 w-full max-w-3xl md:max-w-4xl xl:max-w-full">
        <div className="bg-white rounded-2xl shadow-lg overflow-visible ">
          <div className="px-4 sm:px-6 md:px-8 pt-14 sm:pt-16 pb-6 relative">
            {/* avatar */}
            <div className={`absolute -top-10 sm:-top-12 ${dir === "rtl" ? "right-4 sm:right-8" : "left-4 sm:left-8"} z-20`}>
              <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full ring-4 ring-white shadow-lg overflow-hidden bg-gray-100">
                <img
                  src={profileImage}
                  alt={name || "Profile"}
                  className="w-full h-full object-cover"
                />
              </div>
              {status && (
                <div className="mt-3 mx-5">
                  <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-orange-50 text-orange-700  shadow-sm">
                    <span className="text-sm">
                      {{
                        Cool: "😎",
                        Happy: "😊",
                        Excited: "🚀",
                        Focused: "🎯",
                        Creative: "🎨",
                        Relaxed: "😌",
                        Thoughtful: "🤔",
                      }[status] || "🙂"}
                    </span>
                    {status}
                  </span>
                </div>
              )}
            </div>

            {/* edit */}
            <div className="flex justify-end mb-4">
              <button
                onClick={() => navigate("/settings")}
                className="flex items-center gap-2 px-4 sm:px-5 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-all shadow-md text-sm font-medium"
              >
                <Edit className="w-4 h-4" />
                <span>{t("edit_profile", "Edit Profile")}</span>
              </button>
            </div>

            {/* info */}
            <div className="mb-6">
              {name && (
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-3">
                  {name}
                </h2>
              )}
              {title && <p className="text-gray-600">{title}</p>}
              <div className="flex flex-wrap gap-4 text-sm text-gray-600 mt-3">
                {userLocation && (
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    <span>{userLocation}</span>
                  </div>
                )}
                {joinedText && (
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    <span>{joinedText}</span>
                  </div>
                )}
                {website && (
                  <div className="flex items-center gap-1">
                    <LinkIcon className="w-4 h-4" />
                    <a
                      href={
                        website.startsWith("http")
                          ? website
                          : `https://${website}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="text-orange-600 hover:underline break-all"
                    >
                      {website}
                    </a>
                  </div>
                )}
              </div>

              {/* Social buttons */}
              {profile.socialLinks &&
                (() => {
                  const { tiktok, instagram, facebook, github, twitter } =
                    profile.socialLinks;
                  const hasAny =
                    (tiktok && tiktok.trim()) ||
                    (instagram && instagram.trim()) ||
                    (facebook && facebook.trim()) ||
                    (github && github.trim()) ||
                    (twitter && twitter.trim());

                  if (!hasAny) return null;

                  return (
                    <div className="flex flex-wrap gap-2 mt-5">
                      {tiktok?.trim() && (
                        <a
                          href={ensureUrl(tiktok, "tiktok")}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 text-sm rounded-full border border-slate-600"
                          title="TikTok"
                        >
                          TikTok
                        </a>
                      )}
                      {instagram?.trim() && (
                        <a
                          href={ensureUrl(instagram, "instagram")}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 text-sm rounded-full border border-slate-600"
                          title="Instagram"
                        >
                          Instagram
                        </a>
                      )}
                      {facebook?.trim() && (
                        <a
                          href={ensureUrl(facebook, "facebook")}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 text-sm rounded-full border border-slate-600"
                          title="Facebook"
                        >
                          Facebook
                        </a>
                      )}
                      {github?.trim() && (
                        <a
                          href={ensureUrl(github, "github")}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 text-sm rounded-full border border-slate-600"
                          title="GitHub"
                        >
                          GitHub
                        </a>
                      )}
                      {twitter?.trim() && (
                        <a
                          href={ensureUrl(twitter, "x")}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 text-sm rounded-full border border-slate-600"
                          title="X"
                        >
                          X
                        </a>
                      )}
                    </div>
                  );
                })()}
            </div>

            {/* stats */}
            <div className="grid grid-cols-3 gap-4 sm:gap-8 pb-6 border-b border-slate-100 text-center">
              <div>
                <div className="text-lg sm:text-xl font-bold">
                  {(postsCount ?? 0).toLocaleString()}
                </div>
                <div className="text-gray-500 text-xs sm:text-sm">{t("posts", "Posts")}</div>
              </div>
              <div>
                <div className="text-lg sm:text-xl font-bold">
                  {followersCount.toLocaleString()}
                </div>
                <div className="text-gray-500 text-xs sm:text-sm">
                  {t("followers", "Followers")}
                </div>
              </div>
              <div>
                <div className="text-lg sm:text-xl font-bold">
                  {friendsCount.toLocaleString()}
                </div>
                <div className="text-gray-500 text-xs sm:text-sm">{t("friends", "Friends")}</div>
              </div>
            </div>

            {/* tabs */}
            <div className="mt-6">
              <div className="tabs-wrap rounded-2xl p-1 w-full ">
                <div className="flex items-center justify-between gap-4">
                  {[
                    t("posts", "Posts"),
                    `${t("followers", "Followers")} (${followersCount})`,
                    `${t("friends", "Friends")} (${friendsCount})`,
                  ].map((rawTab) => {
                    // normalize activeTab key (strip counts)
                    const tab = rawTab.replace(/ \(.+\)$/, "");
                    const active = activeTab === tab;
                    return (
                      <button
                        key={rawTab}
                        onClick={() => setActiveTab(tab)}
                        className={[
                          "flex-1 text-sm font-semibold px-3 sm:px-6 py-2 sm:py-2.5 rounded-xl transition-all",
                          active
                            ? "bg-white text-slate-900 dark:ring-1 dark:ring-orange-500 border border-orange-200 shadow-sm"
                            : "dark:text-slate-600 dark:hover:text-slate-700",
                        ].join(" ")}
                        type="button"
                      >
                        {rawTab}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* content */}
        <div className="mt-6">
          {activeTab === "Posts" && (
            <>
              {!showComposer && (
                <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 mb-4 ">
                  <button
                    onClick={() => setShowComposer(true)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-orange-600 text-white font-semibold hover:bg-orange-700 transition"
                  >
                    <Plus className="w-5 h-5" />
                    Create New Post
                  </button>
                </div>
              )}

              {showComposer && (
                <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 space-y-5 mb-4 ">
                  {formErrorBanner && (
                    <div className="text-sm rounded-lg border border-red-200 bg-red-50 text-red-700 p-3">
                      {formErrorBanner}
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <img
                      src={profileImage}
                      alt={name || "Profile"}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div>
                      <p className="font-semibold text-gray-900">
                        {name || "User"}
                      </p>
                      <p className="text-xs text-gray-500">
                        Sharing with friends
                      </p>
                    </div>
                  </div>

                  <div>
                    <textarea
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="What's on your mind? Share your thoughts, experiences…"
                      className={`w-full text-gray-800 border rounded-xl p-3 sm:p-4 resize-none focus:outline-none ${
                        formErrors.content
                          ? "border-red-400 focus:border-red-500"
                          : "border-orange-200 focus:border-orange-400"
                      }`}
                      rows={4}
                    />
                    {formErrors.content && (
                      <p className="mt-1 text-xs text-red-600">
                        {formErrors.content}
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="font-medium text-gray-700 mb-2">
                      How are you feeling?
                    </p>
                    <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 gap-2">
                      {[
                        "😊 Happy",
                        "😍 Excited",
                        "😎 Cool",
                        "🤔 Thoughtful",
                        "😴 Tired",
                        "🎉 Celebrating",
                        "💪 Motivated",
                        "😌 Relaxed",
                        "🔥 Fired Up",
                        "❤️ In Love",
                        "🎨 Creative",
                        "🚀 Ambitious",
                      ].map((m) => (
                        <button
                          key={m}
                          onClick={() => setMood(m)}
                          type="button"
                          className={`px-3 py-1.5 rounded-xl border text-sm ${
                            mood === m
                              ? "bg-orange-100 border-orange-400 text-orange-700"
                              : "border-orange-200 hover:bg-orange-50"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="font-medium text-gray-700 mb-2">
                      Add Location (Optional)
                    </p>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Where are you?"
                      className="w-full  rounded-xl px-3 py-2 text-sm focus:border-orange-400 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="flex items-center justify-center gap-2  rounded-xl px-4 py-3 cursor-pointer hover:bg-orange-50">
                      <ImageIcon className="w-5 h-5" />
                      Add Photo
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={onPickImages}
                        className="hidden"
                      />
                    </label>
                    <label className="flex items-center justify-center gap-2  rounded-xl px-4 py-3 cursor-pointer hover:bg-orange-50">
                      <VideoIcon className="w-5 h-5" />
                      Add Video
                      <input
                        type="file"
                        accept="video/*"
                        multiple
                        onChange={onPickVideos}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {(images.length > 0 || videos.length > 0) && (
                    <div className="space-y-2">
                      {images.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {images.map((f, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-2  rounded-lg px-2 py-1 text-xs"
                            >
                              <span className="truncate max-w-[160px]">
                                {f.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeImageAt(idx)}
                                className="p-1 rounded hover:bg-orange-50"
                                title="Remove"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      {videos.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {videos.map((f, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-2  rounded-lg px-2 py-1 text-xs"
                            >
                              <span className="truncate max-w-[160px]">
                                {f.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeVideoAt(idx)}
                                className="p-1 rounded hover:bg-orange-50"
                                title="Remove"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowComposer(false)}
                      className="px-4 py-2 text-sm  rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleCreatePost}
                      disabled={!content.trim() || posting}
                      className="px-4 py-2 text-sm bg-orange-600 text-white rounded-lg shadow hover:bg-orange-700 disabled:bg-gray-300"
                    >
                      {posting ? "Sharing..." : "Share Post"}
                    </button>
                  </div>
                </div>
              )}

              {/* posts list */}
              <div className="space-y-4">
                {postsState.loading && (
                  <div className="bg-white rounded-xl shadow p-6 text-gray-500 ">
                    Loading posts…
                  </div>
                )}
                {postsState.error && (
                  <div className="bg-white rounded-xl shadow p-6 text-red-600 border border-red-200">
                    {postsState.error}
                  </div>
                )}
                {!postsState.loading &&
                  !postsState.error &&
                  myPosts.length === 0 && (
                    <div className="bg-white rounded-xl shadow p-6 text-gray-500 ">
                      No posts yet.
                    </div>
                  )}

                {myPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    profileImage={profileImage}
                    name={name}
                    userLocation={userLocation}
                    /** menu & edit/delete */
                    menuFor={menuFor}
                    toggleMenu={toggleMenu}
                    onStartEditPost={startEditPost}
                    onDeletePost={confirmAndDelete}
                    editFor={editFor}
                    editText={editText}
                    setEditText={setEditText}
                    busy={busy}
                    onCancelEdit={() => {
                      setEditFor(null);
                      setEditText("");
                    }}
                    onSubmitEdit={submitEditPost}
                    /** reactions */
                    onToggleLike={toggleLike}
                    onToggleShare={toggleShare}
                    onToggleSave={toggleSave}
                    /** comments */
                    isCommentsOpen={!!openComments[post.id]}
                    onToggleComments={toggleComments}
                    commentInput={commentInputs[post.id] || ""}
                    setCommentInput={(val) =>
                      setCommentInputs((p) => ({ ...p, [post.id]: val }))
                    }
                    onAddComment={handleAddComment}
                    localCommentsForPost={localComments[post.id] || []}
                  />
                ))}
              </div>
            </>
          )}

          {activeTab === "Followers" && (
            <div className="bg-white rounded-xl shadow-md p-4 sm:p-6 ">
              {followersState.loading && (
                <div className="text-slate-600">Loading followers…</div>
              )}
              {followersState.error && (
                <div className="text-red-600">{followersState.error}</div>
              )}

              {!followersState.loading &&
                !followersState.error &&
                followers.length === 0 && (
                  <div className="text-slate-600">No followers yet.</div>
                )}

              {!followersState.loading &&
                !followersState.error &&
                followers.length > 0 && (
                  <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-3 sm:gap-4">
                    {followers.map((fl) => (
                      <li
                        key={fl.id}
                        className=" rounded-xl p-3 flex items-center gap-3 transition"
                      >
                        <img
                          src={fl.avatar || FALLBACK_AVATAR}
                          alt={fl.name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">
                            {fl.name}
                          </p>
                          {fl.bio && (
                            <p className="text-xs text-gray-600 truncate">
                              {fl.bio}
                            </p>
                          )}
                        </div>
                        <div className="ml-auto">
                          <button
                            onClick={() => navigate(`/friends/${fl.id}`)}
                            className="px-3 py-1.5 text-xs rounded-lg border border-orange-200 hover:bg-orange-50"
                          >
                            View
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
            </div>
          )}

          {activeTab === "Friends" && (
            <div className="bg-white rounded-xl shadow-md p-4 sm:p-6 ">
              {friendsState.loading && (
                <div className="text-slate-600">Loading friends…</div>
              )}
              {friendsState.error && (
                <div className="text-red-600">{friendsState.error}</div>
              )}

              {!friendsState.loading &&
                !friendsState.error &&
                friends.length === 0 && (
                  <div className="text-slate-600">No friends yet.</div>
                )}

              {!friendsState.loading &&
                !friendsState.error &&
                friends.length > 0 && (
                  <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-3 sm:gap-4">
                    {friends.map((fr) => (
                      <li
                        key={fr.id}
                        className=" rounded-xl p-3 flex items-center gap-3 transition"
                      >
                        <img
                          src={fr.avatar || FALLBACK_AVATAR}
                          alt={fr.name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">
                            {fr.name}
                          </p>
                          {fr.bio && (
                            <p className="text-xs text-gray-600 truncate">
                              {fr.bio}
                            </p>
                          )}
                        </div>
                        <div className="ml-auto">
                          <button
                            onClick={() => navigate(`/friends/${fr.id}`)}
                            className="px-3 py-1.5 text-xs rounded-lg border border-orange-200 hover:bg-orange-50"
                          >
                            View
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ====== helpers used above but defined after component ======
function ensureUrl(value = "", kind) {
  if (!value) return "";
  const v = String(value).trim();
  if (v.startsWith("http://") || v.startsWith("https://")) return v;

  const baseMap = {
    tiktok: "https://www.tiktok.com/@",
    instagram: "https://www.instagram.com/",
    facebook: "https://www.facebook.com/",
    github: "https://github.com/",
    twitter: "https://twitter.com/",
    x: "https://x.com/",
  };
  if (kind && baseMap[kind]) return baseMap[kind] + v.replace(/^@/, "");
  return "https://" + v;
}
function buildProfileFromUser(user, loginCreatedAt) {
  const FALLBACK_AVATAR =
    "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face";
  const FALLBACK_COVER =
    "https://images.unsplash.com/photo-1557683316-973673baf926?w=1200&h=400&fit=crop";

  const avatarUrl =
    (user?.profileImage && user.profileImage.url) ||
    user?.profileImage ||
    user?.avatar ||
    FALLBACK_AVATAR;

  const coverUrl =
    (user?.coverImage && user.coverImage.url) ||
    user?.coverImage ||
    user?.cover ||
    FALLBACK_COVER;

  const social = user?.socialLinks || {};
  const created = loginCreatedAt || user?.createdAt || user?.createAt || "";

  const followerIds = Array.isArray(user?.followers)
    ? user.followers.map(String)
    : [];

  return {
    id: user?._id || user?.id,
    name: user?.username || "",
    title: user?.bio || "",
    status: user?.status || "",
    location: user?.address || "",
    website: user?.website || "",
    profileImage: avatarUrl || FALLBACK_AVATAR,
    coverImage: coverUrl || FALLBACK_COVER,

    posts: Array.isArray(user?.posts) ? user.posts.length : 0,

    // keep both: a count AND the raw IDs to hydrate later
    followers: followerIds.length,
    followerIds,

    following: Array.isArray(user?.following) ? user.following.length : 0,
    joinedText: created
      ? `Joined ${new Date(created).toLocaleString(undefined, {
          month: "long",
          year: "numeric",
        })}`
      : "",
    socialLinks: {
      tiktok: social.tiktok || user?.tiktok || "",
      instagram: social.instagram || "",
      facebook: social.facebook || "",
      github: social.github || "",
      twitter: social.twitter || social.x || "",
    },
  };
}
