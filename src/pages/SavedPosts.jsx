// src/pages/SavedPosts.jsx
import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import toast from "react-hot-toast";
import {
  BookmarkX,
  MessageCircle,
  Heart,
  Search,
  LayoutGrid,
  List,
  X,
  Loader2,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const normalize = (s = "") => s.toLowerCase().trim();
const REFRESH_EVENT = "savedposts:changed";
const LS_SAVED_IDS = "savedPostIds";

/** نطّلع postId و savedPostId من كل صف */
function mapSavedPosts(apiSavedPosts = []) {
  return apiSavedPosts.map((row, i) => {
    const p = row?.post ?? {};
    const postId = p?._id ?? `saved-${i}`;
    const media0 =
      p?.media?.[0]?.url ||
      p?.imageUrl ||
      p?.videoUrl ||
      (typeof p?.media === "string" ? p.media : "") ||
      "";
    const tagArr = Array.isArray(p?.tags) ? p.tags : [];

    return {
      savedPostId: row?._id,      // ده المطلوب للحذف
      postId,                     // مفيد للfallback فقط
      id: postId,                 // key
      author: p?.user?.username || "Unknown",
      title: p?.content || p?.mood || "(no text)",
      mood: p?.mood || "",
      date: p?.createdAt || row?.createdAt || new Date().toISOString(),
      likes:
        typeof p?.likesCount === "number"
          ? p.likesCount
          : Array.isArray(p?.likes)
          ? p.likes.length
          : 0,
      comments:
        typeof p?.commentsCount === "number"
          ? p.commentsCount
          : Array.isArray(p?.comments)
          ? p.comments.length
          : 0,
      tags: tagArr
        .map((t) => (typeof t === "string" ? t : t?.name ?? ""))
        .filter(Boolean)
        .map((t) => (t.startsWith("#") ? t : `#${t}`)),
      mediaUrl: media0,
      isVideo:
        /(\.mp4|\.webm|\.ogg|\.mov|\.m4v)$/i.test(media0) ||
        /\/video(s)?\//i.test(media0) ||
        (p?.media?.[0]?.mimetype || "").toLowerCase().startsWith("video"),
    };
  });
}

export default function SavedPosts() {
  const { token, api } = useAuth();

  const [view, setView] = useState("grid");
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const [rawSaved, setRawSaved] = useState([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 0,
    totalSavedPosts: 0,
    hasNext: false,
    hasPrev: false,
  });

  // بنتتبّع المعرفات اللي بتتمسح (باستخدام savedPostId)
  const [deletingIds, setDeletingIds] = useState(new Set());
  const abortRef = useRef(null);

  const cancelInFlight = () => {
    try {
      abortRef.current?.abort?.();
    } catch {}
    abortRef.current = null;
  };

  const fetchSaved = useCallback(
    async (pageArg = page) => {
      cancelInFlight();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setErr("");
      try {
        if (!token) {
          setErr("Missing auth token. Please sign in again.");
          return;
        }
        // GET الرسمي (بينتهي بسلاش)
        const res = await api.get(`/api/savedPosts/?page=${pageArg}&limit=${limit}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const data = res?.data || {};
        setRawSaved(Array.isArray(data.savedPosts) ? data.savedPosts : []);
        data.pagination && setPagination(data.pagination);
      } catch (e) {
        const isCanceled =
          e?.name === "CanceledError" ||
          e?.code === "ERR_CANCELED" ||
          String(e?.message || "").toLowerCase().includes("canceled");
        if (!isCanceled) {
          const msg =
            e?.response?.data?.message ||
            e?.message ||
            "Failed to fetch saved posts.";
          setErr(msg);
          toast.error(e?.response?.data?.message || "Failed to fetch saved posts");
        }
      } finally {
        setLoading(false);
      }
    },
    [api, token, limit, page]
  );

  useEffect(() => {
    fetchSaved(page);
    return () => cancelInFlight();
  }, [page, fetchSaved]);

  // تحديث تلقائي لو أي صفحة عملت save/unsave
  useEffect(() => {
    const onCustom = () => fetchSaved(1);
    const onStorage = (e) => {
      if (!e || !e.key || e.key === LS_SAVED_IDS) {
        fetchSaved(1);
      }
    };
    window.addEventListener(REFRESH_EVENT, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(REFRESH_EVENT, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, [fetchSaved]);

  const posts = useMemo(() => mapSavedPosts(rawSaved), [rawSaved]);

  const filteredPosts = useMemo(() => {
    const q = normalize(query).replace(/^#/, "");
    return posts.filter((post) => {
      const inTitle = normalize(post.title).includes(q);
      const inAuthor = normalize(post.author).includes(q);
      const inMood = normalize(post.mood || "").includes(q);
      const inTags = post.tags
        .map((t) => normalize(t).replace(/^#/, ""))
        .some((t) => t.includes(q));

      const matchesQuery = q === "" ? true : inTitle || inAuthor || inTags || inMood;

      const matchesActiveTag = !activeTag
        ? true
        : post.tags
            .map((t) => normalize(t).replace(/^#/, ""))
            .some((t) => t === normalize(activeTag).replace(/^#/, ""));

      return matchesQuery && matchesActiveTag;
    });
  }, [posts, query, activeTag]);

  const handleTagClick = (tag) => {
    setActiveTag((curr) => {
      const clean = tag.replace(/^#/, "");
      const same = normalize(curr).replace(/^#/, "") === normalize(clean);
      return same ? "" : tag;
    });
  };

  /**
   * الحذف الصحيح:
   * - الأولى: DELETE /api/savedPosts/:savedPostId
   * - fallback: DELETE /api/savedPosts?id=:savedPostId (أحيانًا بعض الـ routers بتستخدم query)
   * - fallback أخير (لو السيرفر فعلاً بيحذف بـ postId): DELETE /api/savedPosts/:postId
   */
  const handleDelete = async (savedPostId, postId) => {
    if (!savedPostId && !postId) return;
    if (!token) {
      toast.error("Missing auth token. Please sign in again.");
      return;
    }

    const optimisticKey = savedPostId || postId;

    // optimistic UI (نفلتر بالـ savedPostId لو موجود، وإلا بـ postId)
    const prev = rawSaved;
    const next = prev.filter(
      (row) =>
        (row?._id || "") !== savedPostId &&
        (row?.post?._id || row?.postId || "") !== postId
    );
    setRawSaved(next);
    setDeletingIds((s) => new Set(s).add(String(optimisticKey)));

    try {
      // 1) أحذف بالـ savedPostId (الطريق الأصح)
      if (savedPostId) {
        await api.delete(`/api/savedPosts/${savedPostId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } else {
        // 2) fallback: querystring لـ savedPostId (لو Router متوقعه كـ req.query.id)
        try {
          await api.delete(`/api/savedPosts?id=${encodeURIComponent(savedPostId)}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
        } catch {
          // 3) fallback الأخير: بـ postId (لو السيرفر فعلاً بيحذف بـ postId)
          await api.delete(`/api/savedPosts/${postId}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
        }
      }

      toast.success("Removed from saved posts");

      // بلّغ باقي الصفحات
      try {
        window.dispatchEvent(
          new CustomEvent(REFRESH_EVENT, {
            detail: { savedPostId, postId, action: "unsave" },
          })
        );
      } catch {}
    } catch (e) {
      // رولباك لو فشل الكل
      setRawSaved(prev);
      toast.error(
        e?.response?.data?.message || e?.message || "Failed to delete saved post"
      );
    } finally {
      setDeletingIds((s) => {
        const copy = new Set(s);
        copy.delete(String(optimisticKey));
        return copy;
      });
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <h1 className="text-2xl md:text-3xl font-bold mb-1">Saved Posts</h1>
      <p className="text-gray-500 mb-6">Your bookmarked posts and favorite content</p>

      <div className="mb-6 border border-gray-200 p-4 md:p-6 rounded-xl">
        <div className="relative w-full">
          <Search className="absolute top-2.5 left-3 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search by text, author, tag, or mood…"
            className="w-full pl-10 pr-28 py-2 rounded-lg border border-gray-300 bg-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-300/70"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {activeTag && (
            <button
              onClick={() => setActiveTag("")}
              className="absolute right-2 top-1.5 inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-orange-100 text-orange-700 hover:bg-orange-200 transition"
              title="Clear tag filter"
            >
              <span>#{activeTag.replace(/^#/, "")}</span>
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {err && (
        <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{err}</div>
      )}
      {loading && (
        <div className="mb-4 inline-flex items-center gap-2 text-gray-600">
          <Loader2 className="animate-spin" size={18} /> Loading saved posts…
        </div>
      )}

      <div className="flex items-center justify-end mb-4 gap-2">
        <button
          onClick={() => setView("grid")}
          className={`p-2 rounded ${view === "grid" ? "" : ""}`}
        >
          <LayoutGrid size={18} />
        </button>
        <button
          onClick={() => setView("list")}
          className={`p-2 rounded ${view === "list" ? "" : ""}`}
        >
          <List size={18} />
        </button>
      </div>

      <div className={view === "grid" ? "grid sm:grid-cols-2 gap-6" : "flex flex-col gap-6"}>
        {filteredPosts.map((post) => {
          const delKey = String(post.savedPostId || post.postId);
          const isDeleting = deletingIds.has(delKey);
          return (
            <div key={post.id} className="border rounded-xl p-4 shadow-sm hover:shadow-md duration-300 group bg-white">
              <div className="overflow-hidden rounded-lg h-80">
                {post.mediaUrl ? (
                  post.isVideo ? (
                    <video src={post.mediaUrl} controls className="mb-3 w-full  h-80 object-cover" />
                  ) : (
                    <img src={post.mediaUrl} alt="Post" className="mb-3 w-full h-80 object-cover group-hover:scale-[1.03] duration-500" />
                  )
                ) : null}
              </div>

              {post.tags?.length > 0 && (
                <div className="flex flex-wrap gap-2 text-sm text-orange-600 my-3">
                  {post.tags.map((tag, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => handleTagClick(tag)}
                      className={`px-3 py-1.5 rounded-full border duration-300 ${
                        normalize(activeTag) === normalize(tag)
                          ? "bg-orange-500 text-white border-orange-500"
                          : "border-orange-500 hover:bg-orange-500 hover:text-white"
                      }`}
                      title="Filter by this tag"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}

              <h2 className="font-semibold text-base my-5 break-words ">{post.title}</h2>
              <div className="text-sm text-gray-500 my-5 flex justify-between">
                <span>By {post.author}</span>
                <span>Saved {new Date(post.date).toLocaleString()}</span>
              </div>

              <div className="flex items-center justify-between mt-3 text-sm text-gray-600">
                <div className="flex gap-4 my-3">
                  <div className="flex items-center gap-1">
                    <Heart size={14} /> {post.likes}
                  </div>
                  <div className="flex items-center gap-1">
                    <MessageCircle size={14} /> {post.comments}
                  </div>
                </div>

                <button
                  onClick={() => handleDelete(post.savedPostId, post.postId)}
                  disabled={isDeleting}
                  className={`p-3 rounded-full flex items-center justify-center duration-300 ${
                    isDeleting
                      ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                      : "text-gray-400 hover:bg-orange-500 hover:text-white"
                  }`}
                  title={isDeleting ? "Removing…" : "Remove from saved posts"}
                >
                  {isDeleting ? <Loader2 className="animate-spin" size={18} /> : <BookmarkX size={20} />}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {!loading && filteredPosts.length === 0 && (
        <div className="text-center text-orange-500 py-12 border rounded-xl bg-white w-full">No posts found.</div>
      )}

      {pagination?.totalSavedPosts > 0 && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={!pagination.hasPrev}
            className={`px-3 py-1.5 rounded border ${
              pagination.hasPrev ? "bg-orange-50 text-orange-500 hover:bg-orange-100 " : "bg-white text-gray-500 cursor-not-allowed flex "
            }`}
          >
            <ChevronLeft /> Prev
          </button>
          <span className="text-sm text-gray-600">
            Page {pagination.currentPage} of {Math.max(1, pagination.totalPages)}
          </span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={!pagination.hasNext}
            className={`px-3 py-1.5 rounded border ${
              pagination.hasNext ? "bg-orange-50 text-orange-500 hover:bg-orange-100 " : "bg-white text-gray-500 cursor-not-allowed flex "
            }`}
          >
            Next <ChevronRight />
          </button>
        </div>
      )}
    </div>
  );
}
