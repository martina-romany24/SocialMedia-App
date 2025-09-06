import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { useTranslation } from 'react-i18next';

/* ================== Config ================== */
const BASE = "https://socialmediaback-production.up.railway.app";
const apiUrl = (p) => (BASE ? `${BASE}${p}` : p);

const PER_PAGE = 10;
const DEBOUNCE_MS = 350;

const placeholderAvatar =
  "https://ui-avatars.com/api/?name=U&background=EEE&color=777";

/* Endpoints */
const FOLLOW_PATH = (id) => `/api/follow/follow/${id}`;
const UNFOLLOW_PATH = (id) => `/api/follow/unfollow/${id}`;
const ADD_FRIEND_PATH = (id) => `/api/friends/${id}`;
/* Try these (first that succeeds) for canceling a friend request */
const CANCEL_REQUEST_PATHS = (id) => [
  `/api/friends/cancel/${id}`,
  `/api/friends/unrequest/${id}`,
  `/api/friends/remove-request/${id}`,
];

/* Save / Unsave post (try multiple options) */
const SAVE_POST_PATHS = (id) => [
  `/api/posts/save/${id}`,
  `/api/save/post/${id}`,
  `/api/posts/${id}/save`,
];
const UNSAVE_POST_PATHS = (id) => [
  `/api/posts/unsave/${id}`,
  `/api/save/post/${id}/remove`,
  `/api/posts/${id}/unsave`,
];

/* ================== Utils ================== */
const authHeader = () => {
  const raw =
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    localStorage.getItem("access_token") ||
    "";
  if (!raw) return {};
  return { Authorization: raw.startsWith("Bearer ") ? raw : `Bearer ${raw}` };
};
const assertJson = (res) => {
  const ct = (res?.headers?.["content-type"] || "").toLowerCase();
  if (!ct.includes("application/json"))
    throw new Error(`Expected JSON, got "${ct || "unknown"}"`);
  return res;
};

const isVideo = (url = "") =>
  url.endsWith(".mp4") ||
  url.endsWith(".webm") ||
  url.endsWith(".ogg") ||
  url.includes("/video/");

/* Local cache (to persist state across refresh) */
const LS_FOLLOW = "search_follow_map";
const LS_FRIEND = "search_friendreq_map";
const LS_SAVED = "search_saved_posts";

const readMap = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k) || "{}");
  } catch {
    return {};
  }
};
const writeMap = (k, obj) => localStorage.setItem(k, JSON.stringify(obj));

/* Try multiple GET endpoints (first one that works) */
const tryGetOne = async (api, paths, config) => {
  let lastErr;
  for (const p of paths) {
    try {
      return await api.get(apiUrl(p), config);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
};

/* ================== Page ================== */
export default function SearchPage() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("all"); // all | people | posts
  const [query, setQuery] = useState("");

  // Users state
  const [users, setUsers] = useState([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersPag, setUsersPag] = useState({
    currentPage: 1,
    totalPages: 1,
    totalUsers: 0,
    hasNext: false,
    hasPrev: false,
  });
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Posts state
  const [posts, setPosts] = useState([]);
  const [postsPage, setPostsPage] = useState(1);
  const [postsPag, setPostsPag] = useState({
    currentPage: 1,
    totalPages: 1,
    totalPosts: 0,
    hasNext: false,
    hasPrev: false,
  });
  const [loadingPosts, setLoadingPosts] = useState(false);

  // Persisted toggles
  const [followMap, setFollowMap] = useState(() => readMap(LS_FOLLOW));
  const [friendReqMap, setFriendReqMap] = useState(() => readMap(LS_FRIEND));
  const [savedPostsMap, setSavedPostsMap] = useState(() => readMap(LS_SAVED));

  useEffect(() => writeMap(LS_FOLLOW, followMap), [followMap]);
  useEffect(() => writeMap(LS_FRIEND, friendReqMap), [friendReqMap]);
  useEffect(() => writeMap(LS_SAVED, savedPostsMap), [savedPostsMap]);

  const api = useMemo(() => {
    const inst = axios.create();
    inst.interceptors.response.use(assertJson, (e) => Promise.reject(e));
    return inst;
  }, []);

  const abortUsers = useRef(null);
  const abortPosts = useRef(null);

  const cancelUsers = () => {
    try {
      abortUsers.current?.abort?.();
    } catch { /* empty */ }
    abortUsers.current = null;
  };
  const cancelPosts = () => {
    try {
      abortPosts.current?.abort?.();
    } catch { /* empty */ }
    abortPosts.current = null;
  };

  const handleErr = (e, fallback) => {
    const msg =
      e?.response?.data?.message ||
      e?.response?.data?.error ||
      e?.message ||
      fallback;
    console.error(msg);
  };

  const normalizeUsers = (arr) =>
    arr.map((u) => ({
      id: u._id || u.id,
      username: u.username || u.name || "User",
      bio: u.bio || "",
      avatar: u?.profileImage?.url || u?.avatar || placeholderAvatar,
      friendsCount: Array.isArray(u?.friends) ? u.friends.length : undefined,
      // Prefer backend flags; fallback to caches.
      isFollowing: !!(u?.isFollowing ?? followMap[u._id || u.id]),
      hasRequested: !!(
        u?.hasRequested ??
        u?.requested ??
        friendReqMap[u._id || u.id]
      ),
    }));

  /* ------------------------------ Fetchers ------------------------------ */
  const fetchUsers = async (page = 1) => {
    cancelUsers();
    setLoadingUsers(true);
    const controller = new AbortController();
    abortUsers.current = controller;

    const baseParams = { page, limit: PER_PAGE };
    if (query.trim()) baseParams.q = query.trim();

    try {
      let res;
      try {
        res = await api.get(apiUrl("/api/search/users"), {
          headers: { ...authHeader() },
          params: baseParams,
          signal: controller.signal,
        });
      } catch {
        // try ?query instead of ?q
        const alt = { ...baseParams };
        if (alt.q) {
          alt.query = alt.q;
          delete alt.q;
        }
        res = await api.get(apiUrl("/api/search/users"), {
          headers: { ...authHeader() },
          params: alt,
          signal: controller.signal,
        });
      }

      const got = Array.isArray(res?.data?.users)
        ? res.data.users
        : Array.isArray(res?.data)
        ? res.data
        : [];

      setUsers(normalizeUsers(got));
      setUsersPag({
        currentPage: res?.data?.pagination?.currentPage ?? page,
        totalPages: res?.data?.pagination?.totalPages ?? 1,
        totalUsers: res?.data?.pagination?.totalUsers ?? got.length,
        hasNext: !!res?.data?.pagination?.hasNext,
        hasPrev: !!res?.data?.pagination?.hasPrev,
      });
    } catch (e) {
      handleErr(e, "Failed to fetch users");
      setUsers([]);
      setUsersPag({
        currentPage: 1,
        totalPages: 1,
        totalUsers: 0,
        hasNext: false,
        hasPrev: false,
      });
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchPosts = async (page = 1) => {
    cancelPosts();
    setLoadingPosts(true);
    const controller = new AbortController();
    abortPosts.current = controller;

    const baseParams = { page, limit: PER_PAGE };
    if (query.trim()) baseParams.q = query.trim();

    try {
      let res;
      try {
        res = await api.get(apiUrl("/api/search/posts"), {
          headers: { ...authHeader() },
          params: baseParams,
          signal: controller.signal,
        });
      } catch {
        const alt = { ...baseParams };
        if (alt.q) {
          alt.query = alt.q;
          delete alt.q;
        }
        res = await api.get(apiUrl("/api/search/posts"), {
          headers: { ...authHeader() },
          params: alt,
          signal: controller.signal,
        });
      }

      const got = Array.isArray(res?.data?.posts)
        ? res.data.posts
        : Array.isArray(res?.data)
        ? res.data
        : [];

      setPosts(got);
      setPostsPag({
        currentPage: res?.data?.pagination?.currentPage ?? page,
        totalPages: res?.data?.pagination?.totalPages ?? 1,
        totalPosts: res?.data?.pagination?.totalPosts ?? got.length,
        hasNext: !!res?.data?.pagination?.hasNext,
        hasPrev: !!res?.data?.pagination?.hasPrev,
      });
    } catch (e) {
      handleErr(e, "Failed to fetch posts");
      setPosts([]);
      setPostsPag({
        currentPage: 1,
        totalPages: 1,
        totalPosts: 0,
        hasNext: false,
        hasPrev: false,
      });
    } finally {
      setLoadingPosts(false);
    }
  };

  /* ------------------------------ Effects ------------------------------ */
  useEffect(() => {
    const t = setTimeout(() => {
      setUsersPage(1);
      setPostsPage(1);
      fetchUsers(1);
      fetchPosts(1);
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    fetchUsers(usersPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usersPage]);

  useEffect(() => {
    fetchPosts(postsPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postsPage]);

  useEffect(() => {
    // initial
    fetchUsers(1);
    fetchPosts(1);
    return () => {
      cancelUsers();
      cancelPosts();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ------------------------------ Actions ------------------------------ */
  const goToProfile = (userId) => {
    // let the profile page read this and call GET /api/users/profile?userId=...
    localStorage.setItem("profile_user_id", userId);
    window.location.href = `/profile/${userId}`;
  };

  const setUserPatch = (userId, patch) =>
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...patch } : u)));

  const onToggleFollow = async (user) => {
    const userId = user.id;
    const currently = !!user.isFollowing;

    // optimistic
    setUserPatch(userId, { isFollowing: !currently });
    setFollowMap((m) => ({ ...m, [userId]: !currently }));

    try {
      const path = currently ? UNFOLLOW_PATH(userId) : FOLLOW_PATH(userId);
      await api.get(apiUrl(path), { headers: { ...authHeader() } });
    } catch (e) {
      // rollback
      setUserPatch(userId, { isFollowing: currently });
      setFollowMap((m) => ({ ...m, [userId]: currently }));
      handleErr(e, currently ? "Failed to unfollow" : "Failed to follow");
    }
  };

  const onToggleFriendRequest = async (user) => {
    const userId = user.id;
    const currently = !!user.hasRequested;

    // optimistic
    setUserPatch(userId, { hasRequested: !currently });
    setFriendReqMap((m) => ({ ...m, [userId]: !currently }));

    try {
      if (currently) {
        // cancel request
        await tryGetOne(api, CANCEL_REQUEST_PATHS(userId), {
          headers: { ...authHeader() },
        });
      } else {
        // send request
        await api.get(apiUrl(ADD_FRIEND_PATH(userId)), {
          headers: { ...authHeader() },
        });
      }
    } catch (e) {
      // rollback
      setUserPatch(userId, { hasRequested: currently });
      setFriendReqMap((m) => ({ ...m, [userId]: currently }));
      handleErr(e, currently ? "Failed to cancel request" : "Failed to add friend");
    }
  };

  const onToggleSavePost = async (post) => {
    const postId = post._id || post.id;
    const currently = !!savedPostsMap[postId];

    // optimistic
    setSavedPostsMap((m) => ({ ...m, [postId]: !currently }));

    try {
      if (currently) {
        await tryGetOne(api, UNSAVE_POST_PATHS(postId), {
          headers: { ...authHeader() },
        });
      } else {
        await tryGetOne(api, SAVE_POST_PATHS(postId), {
          headers: { ...authHeader() },
        });
      }
    } catch (e) {
      // rollback
      setSavedPostsMap((m) => ({ ...m, [postId]: currently }));
      handleErr(e, currently ? "Failed to unsave post" : "Failed to save post");
    }
  };

  /* ------------------------------ UI helpers ------------------------------ */
  const Pager = ({ pag, onPrev, onNext, loading }) => (
    <div className="flex items-center justify-between mt-4">
      <button
        className="px-3 py-2 rounded-md border text-sm disabled:opacity-50"
        onClick={onPrev}
        disabled={loading || !pag.hasPrev}
      >
        Prev
      </button>
      <div className="text-sm text-gray-600">
        Page {pag.currentPage} of {pag.totalPages}
      </div>
      <button
        className="px-3 py-2 rounded-md border text-sm disabled:opacity-50"
        onClick={onNext}
        disabled={loading || !pag.hasNext}
      >
        Next
      </button>
    </div>
  );

  /* ------------------------------ Render ------------------------------ */
  return (
    <div className="min-h-screen  p-4 md:p-8">
      {/* Search Header */}
      <div className="max-w-3xl mx-auto mb-6">
        <div className="relative">
          <input
            type="text"
            placeholder="Search people or posts…"
            className="w-full p-4 pl-12 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-lg bg-white"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <svg
            className="absolute left-4 top-4 h-6 w-6 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-3xl mx-auto mb-6">
        <div className="inline-flex bg-white rounded-lg shadow-sm border p-1 gap-2 w-full ">
            {["all", "people", "posts"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-md text-sm w-full ${
                  activeTab === tab
                    ? "bg-orange-500 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {tab === "all" ? t('all', 'All') : t(tab, tab.charAt(0).toUpperCase() + tab.slice(1))}
              </button>
            ))}
        </div>
      </div>

      {/* Main */}
      <div className="max-w-3xl mx-auto space-y-10">
        {/* People */}
        {(activeTab === "all" || activeTab === "people") && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">{t('people', 'People')}</h2>
              <span className="text-sm text-gray-500">
                {usersPag.totalUsers} {t('result', 'result')}{usersPag.totalUsers === 1 ? '' : t('results', 's')}
              </span>
            </div>

            {loadingUsers ? (
              <div className="text-gray-500 py-6">{t('loading_users', 'Loading users…')}</div>
            ) : users.length === 0 ? (
              <div className="text-gray-500 py-6">{t('no_people_found', 'No people found.')}</div>
            ) : (
              <>
                <div className="space-y-3">
                  {users.map((u) => (
                    <div
                      key={u.id}
                      className="bg-white rounded-lg shadow p-4 hover:shadow-md transition-all duration-300"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start">
                          <img
                            src={u.avatar}
                            alt={u.username}
                            className="h-12 w-12 rounded-full mr-4 object-cover border cursor-pointer"
                            onClick={() => goToProfile(u.id)}
                          />
                          <div>
                            <h3
                              className="font-medium text-lg cursor-pointer hover:underline"
                              onClick={() => goToProfile(u.id)}
                            >
                              {u.username}
                            </h3>
                            {u.bio ? (
                              <p className="text-gray-600">{u.bio}</p>
                            ) : null}
                            {u.friendsCount !== undefined && (
                              <p className="text-gray-500 text-sm mt-1">
                                {u.friendsCount} friends
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          {/* Follow / Unfollow */}
                          <button
                            onClick={() => onToggleFollow(u)}
                            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors border ${
                              u.isFollowing
                                ? "bg-white text-orange-500 border-orange-500 hover:bg-orange-50"
                                : "bg-orange-500 text-white border-transparent hover:bg-orange-600"
                            }`}
                          >
                            {u.isFollowing ? t('unfollow', 'Unfollow') : t('follow', 'Follow')}
                          </button>

                          {/* Add / Cancel request */}
                          <button
                            onClick={() => onToggleFriendRequest(u)}
                            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors border ${
                              u.hasRequested
                                ? "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                                : "bg-gray-900 text-white border-transparent hover:bg-black"
                            }`}
                          >
                            {u.hasRequested ? t('cancel_request', 'Cancel Request') : t('add_friend', 'Add Friend')}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <Pager
                  pag={usersPag}
                  loading={loadingUsers}
                  onPrev={() => setUsersPage((p) => Math.max(1, p - 1))}
                  onNext={() =>
                    setUsersPage((p) => (usersPag.hasNext ? p + 1 : p))
                  }
                />
              </>
            )}
          </section>
        )}

        {/* Posts */}
        {(activeTab === "all" || activeTab === "posts") && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">{t('posts', 'Posts')}</h2>
              <span className="text-sm text-gray-500">
                {postsPag.totalPosts} {t('result', 'result')}{postsPag.totalPosts === 1 ? '' : t('results', 's')}
              </span>
            </div>

            {loadingPosts ? (
              <div className="text-gray-500 py-6">{t('loading_posts', 'Loading posts…')}</div>
            ) : posts.length === 0 ? (
              <div className="text-gray-500 py-6">{t('no_posts_found', 'No posts found.')}</div>
            ) : (
              <>
                <div className="space-y-3">
                  {posts.map((p) => {
                    const media = Array.isArray(p.media) ? p.media : [];
                    const first = media[0]?.url;
                    const saved = !!savedPostsMap[p._id || p.id];

                    return (
                      <div
                        key={p._id || p.id}
                        className="relative bg-white rounded-lg shadow p-4 hover:shadow-md transition-all duration-300"
                      >
                        {/* Save icon */}
                        <button
                          className="absolute right-4 top-4"
                          onClick={() => onToggleSavePost(p)}
                          title={saved ? t('unsave', 'Unsave') : t('save', 'Save')}
                        >
                          {saved ? (
                            // Filled bookmark
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 24 24"
                              fill="currentColor"
                              className="w-6 h-6 text-orange-500"
                            >
                              <path d="M6 2h12a2 2 0 0 1 2 2v18l-8-4-8 4V4a2 2 0 0 1 2-2z" />
                            </svg>
                          ) : (
                            // Outline bookmark
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth="1.5"
                              stroke="currentColor"
                              className="w-6 h-6 text-gray-500"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M17.25 6.75V21L12 18l-5.25 3V6.75A2.25 2.25 0 0 1 9 4.5h6a2.25 2.25 0 0 1 2.25 2.25z"
                              />
                            </svg>
                          )}
                        </button>

                        <div className="flex items-center mb-3">
                          <img
                            src={p?.user?.profileImage?.url || placeholderAvatar}
                            alt={p?.user?.username || "User"}
                            className="h-10 w-10 rounded-full mr-3 object-cover border cursor-pointer"
                            onClick={() => goToProfile(p?.user?._id)}
                          />
                          <div>
                            <h3
                              className="font-medium cursor-pointer hover:underline"
                              onClick={() => goToProfile(p?.user?._id)}
                            >
                              {p?.user?.username || "Unknown"}
                            </h3>
                            <p className="text-gray-500 text-sm">
                              {new Date(p.createdAt).toLocaleString()}
                              {p.mood ? ` • ${p.mood}` : ""}
                            </p>
                          </div>
                        </div>

                        {p.content ? (
                          <p className="text-gray-800 mb-3">{p.content}</p>
                        ) : null}

                        {first && (
                          <div className="rounded-lg overflow-hidden border">
                            {isVideo(first) ? (
                              <video src={first} className="w-full h-auto" controls />
                            ) : (
                              <img
                                src={first}
                                alt="post media"
                                className="w-full h-auto object-cover"
                              />
                            )}
                          </div>
                        )}

                        <div className="mt-3 text-sm text-gray-600">
                          <span>{t('likes', 'Likes')}: {p.likesCount ?? 0}</span>
                          <span className="mx-2">•</span>
                          <span>{t('comments', 'Comments')}: {p.commentsCount ?? 0}</span>
                          <span className="mx-2">•</span>
                          <span>{t('shares', 'Shares')}: {p.sharedCount ?? 0}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Pager
                  pag={postsPag}
                  loading={loadingPosts}
                  onPrev={() => setPostsPage((p) => Math.max(1, p - 1))}
                  onNext={() => setPostsPage((p) => (postsPag.hasNext ? p + 1 : p))}
                />
              </>
            )}
          </section>
        )}
      </div>
    </div>
  );
}