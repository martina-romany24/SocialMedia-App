import React from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  MoreHorizontal,
  MessageCircle,
  Repeat2,
  Heart,
  Bookmark,
  X,
} from "lucide-react";

function ResponsiveMedia({ image, video, onClickImage }) {
  const [shape, setShape] = React.useState("landscape");

  const aspectClass =
    shape === "portrait"
      ? "aspect-[9/16] xs:aspect-[3/4]"
      : shape === "square"
      ? "aspect-square"
      : "aspect-video";

  const objClass = shape === "portrait" ? "object-cover" : "object-contain";

  return (
    <div
      className={`relative w-full overflow-hidden ${aspectClass} bg-black/10 max-h-200`}
    >
      {video ? (
        <video
          src={video}
          controls
          playsInline
          preload="metadata"
          className={`absolute inset-0 w-full h-full ${objClass}`}
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            const r = (v.videoWidth || 16) / (v.videoHeight || 9);
            setShape(r < 0.95 ? "portrait" : r > 1.05 ? "landscape" : "square");
          }}
        />
      ) : (
        <img
          src={image}
          alt=""
          loading="lazy"
          onClick={onClickImage}
          className={`absolute inset-0 w-full h-full ${objClass} ${
            onClickImage ? "cursor-pointer" : ""
          }`}
          onLoad={(e) => {
            const img = e.currentTarget;
            const r = (img.naturalWidth || 16) / (img.naturalHeight || 9);
            setShape(r < 0.95 ? "portrait" : r > 1.05 ? "landscape" : "square");
          }}
        />
      )}
    </div>
  );
}

/**
 * PostCard: عرض البوست
 */
export default function PostCard({
  post,

  // بيانات المستخدم لعرض الهيدر
  profileImage,
  name,
  userLocation,

  // منيو والإجراءات
  menuFor,
  toggleMenu,
  onStartEditPost,
  onDeletePost,

  // حالة وتحرير النص
  editFor,
  editText,
  setEditText,
  busy,
  onCancelEdit,
  onSubmitEdit,

  // تفاعل لايك/شِير/سيف
  onToggleLike,
  onToggleShare,
  onToggleSave,

  // التعليقات
  isCommentsOpen,
  onToggleComments,
  commentInput,
  setCommentInput,
  onAddComment,
  localCommentsForPost = [],
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const authorId =
    post?.author?._id ||
    post?.author?.id ||
    post?.author?.userId ||
    post?.user?._id ||
    post?.user?.id ||
    post?.userId ||
    post?.ownerId ||
    null;

  const goToAuthor = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    if (!authorId) return; 
    navigate(`/friends/${authorId}`); 
  };

  return (
    <div className="bg-white rounded-xl shadow-sm  overflow-hidden">
      {/* header */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={profileImage}
            alt={name || t("postCard.user")}
            onClick={goToAuthor}
            className="w-10 h-10 rounded-full object-cover flex-shrink-0 cursor-pointer"
            title={t("postCard.viewProfile")}
          />
          <div className="min-w-0">
            <h3
              className="font-semibold text-gray-900 text-sm truncate cursor-pointer hover:underline"
              onClick={goToAuthor}
              title={t("postCard.viewProfile")}
            >
              {name || t("postCard.user")}
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <span className="whitespace-nowrap">{post.timeAgo}</span>

              {(post.location || userLocation) && (
                <>
                  <span>•</span>
                  <span className="truncate">
                    {post.location || userLocation}
                  </span>
                </>
              )}

              {post.mood && (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border
                  bg-slate-100 text-slate-700 border-orange-200
                  dark:bg-[#111827] dark:text-slate-200 dark:border-orange-300"
                  title={t("postCard.mood")}
                >
                  {post.mood}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* actions menu trigger */}
        <div className="relative">
          <button
            onClick={() => toggleMenu(post.id)}
            className="p-2 hover:bg-orange-50 rounded-full transition-colors focus:outline-none"
            aria-haspopup="menu"
            aria-expanded={menuFor === post.id}
          >
            <MoreHorizontal className="w-5 h-5 text-gray-500" />
          </button>

          {menuFor === post.id && (
            <div
              role="menu"
              className="absolute right-0 top-10 z-30 w-44 rounded-xl  bg-white shadow-lg overflow-hidden"
            >
              <button
                onClick={() => onStartEditPost(post)}
                className="w-full text-left px-3 py-2 text-sm hover:bg-orange-50"
                role="menuitem"
              >
                {t("postCard.editText")}
              </button>
              <button
                onClick={() => onDeletePost(post)}
                className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                role="menuitem"
              >
                {t("postCard.deletePost")}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* text OR inline editor */}
      {editFor?.id === post.id ? (
        <div className="px-4 pb-3">
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            rows={3}
            className="w-full text-gray-800  rounded-xl p-3 focus:outline-none focus:border-orange-400"
            placeholder={t("postCard.editPlaceholder")}
          />
          <div className="flex justify-end gap-2 mt-2">
            <button
              type="button"
              onClick={onCancelEdit}
              className="px-3 py-1.5 text-sm  rounded-lg"
            >
              {t("postCard.cancel")}
            </button>
            <button
              type="button"
              onClick={onSubmitEdit}
              disabled={busy.patch || !editText.trim()}
              className="px-3 py-1.5 text-sm bg-orange-600 text-white rounded-lg disabled:bg-gray-300"
            >
              {busy.patch ? t("postCard.saving") : t("postCard.save")}
            </button>
          </div>
        </div>
      ) : (
        post.content && (
          <div className="px-4 pb-3 text-gray-800 text-sm leading-relaxed break-words">
            {post.content}
          </div>
        )
      )}

      {/* media (clicking image goes to profile; video keeps its controls) */}
      {(post.video || post.image) && (
        <ResponsiveMedia
          image={post.image}
          video={post.video}
        />
      )}

      {/* status under media */}
      {(post.status || post.createdAt) && (
        <div className="flex flex-wrap items-center gap-2 px-4 py-2 text-xs ">
          {post.status && (
            <span className="inline-block px-2 py-1 rounded-full bg-orange-50 text-orange-700 ">
              {post.status}
            </span>
          )}
        </div>
      )}

      {/* stats row */}
      <div className="px-4 py-2 text-xs text-gray-500 border-t border-slate-100">
        <span>{post.likes} {t("postCard.likes")}</span>
        <span className="ml-4">{post.comments} {t("postCard.comments")}</span>
        <span className="ml-4">{post.shares} {t("postCard.shares")}</span>
      </div>

      {/* actions */}
      <div>
        <div className="grid grid-cols-4 divide-x divide-orange-100">
          {/* Like */}
          <button
            onClick={() => onToggleLike(post.id)}
            className={["flex flex-col items-center justify-center gap-1","py-2.5 sm:py-3 min-h-[52px] w-full select-none","text-gray-600 hover:bg-orange-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400",post.liked ? "text-red-600" : "",].join(" ")}
            aria-label={post.liked ? t("postCard.unlike") : t("postCard.like")}
          >
            <Heart className={`w-4 h-4 ${post.liked ? "fill-current" : ""}`} />
            <span className="text-[11px] sm:text-xs leading-none font-medium">{t("postCard.like")}</span>
          </button>
          {/* Comment */}
          <button
            onClick={() => onToggleComments(post.id)}
            className="flex flex-col items-center justify-center gap-1 py-2.5 sm:py-3 min-h-[52px] w-full select-none text-gray-600 hover:bg-orange-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            aria-label={t("postCard.comment")}
          >
            <MessageCircle className="w-4 h-4" />
            <span className="text-[11px] sm:text-xs leading-none font-medium">{t("postCard.comment")}</span>
          </button>
          {/* Share */}
          <button
            onClick={() => onToggleShare(post.id)}
            className={["flex flex-col items-center justify-center gap-1","py-2.5 sm:py-3 min-h-[52px] w/full select-none","text-gray-600 hover:bg-orange-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400",post.shared ? "text-green-600" : "",].join(" ")}
            aria-label={t("postCard.share")}
          >
            <Repeat2 className="w-4 h-4" />
            <span className="text-[11px] sm:text-xs leading-none font-medium">{t("postCard.share")}</span>
          </button>
          {/* Save */}
          <button
            onClick={() => onToggleSave(post.id)}
            className={["flex flex-col items-center justify-center gap-1","py-2.5 sm:py-3 min-h-[52px] w/full select-none","text-gray-600 hover:bg-orange-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400",post.saved ? "text-orange-600" : "",].join(" ")}
            aria-label={post.saved ? t("postCard.unsave") : t("postCard.save")}
          >
            <Bookmark className={`w-4 h-4 ${post.saved ? "fill-current" : ""}`} />
            <span className="text-[11px] sm:text-xs leading-none font-medium">{t("postCard.save")}</span>
          </button>
        </div>
      </div>

      {/* comments */}
      {isCommentsOpen && (
        <div className="px-4 sm:px-6 pb-5 border-t border-orange-100">
          <div className="flex items-center gap-2 py-3">
            <img
              src={profileImage}
              alt={name || t("postCard.user")}
              className="w-8 h-8 rounded-full object-cover"
            />
            <input
              type="text"
              value={commentInput || ""}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder={t("postCard.writeComment")}
              className="flex-1  rounded-full px-4 py-2 text-sm focus:outline-none focus:border-orange-400"
            />
            <button
              onClick={() => onAddComment(post.id)}
              className="bg-orange-600 text-white px-4 py-2 rounded-full text-sm hover:bg-orange-700"
            >
              {t("postCard.post")}
            </button>
          </div>

          {/* static examples + local comments */}
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <div className="w-8 h-8 rounded-full bg-gray-200 flex-shrink-0" />
              <div className="bg-gray-50 px-3 py-2 rounded-xl border border-orange-100">
                <p className="text-sm font-semibold">
                  {t("postCard.exampleComment1.author")}
                </p>
                <p className="text-sm text-gray-700">
                  {t("postCard.exampleComment1.text")}
                </p>
                <div className="text-xs text-gray-500 mt-1">
                  {t("postCard.exampleComment1.time")}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <div className="w-8 h-8 rounded-full bg-gray-200 flex-shrink-0" />
              <div className="bg-gray-50 px-3 py-2 rounded-xl border border-orange-100">
                <p className="text-sm font-semibold">
                  {t("postCard.exampleComment2.author")}
                </p>
                <p className="text-sm text-gray-700">
                  {t("postCard.exampleComment2.text")}
                </p>
                <div className="text-xs text-gray-500 mt-1">
                  {t("postCard.exampleComment2.time")}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <div className="w-8 h-8 rounded-full bg-gray-200 flex-shrink-0" />
              <div className="bg-gray-50 px-3 py-2 rounded-xl border border-orange-100">
                <p className="text-sm font-semibold">
                  {t("postCard.exampleComment3.author")}
                </p>
                <p className="text-sm text-gray-700">
                  {t("postCard.exampleComment3.text")}
                </p>
                <div className="text-xs text-gray-500 mt-1">
                  {t("postCard.exampleComment3.time")}
                </div>
              </div>
            </div>

            {localCommentsForPost.map((c) => (
              <div key={c.id} className="flex items-start gap-2">
                <img
                  src={c.avatar}
                  alt={c.author}
                  className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                />
                <div className="bg-gray-50 px-3 py-2 rounded-xl border border-orange-100">
                  <p className="text-sm font-semibold">{c.author}</p>
                  <p className="text-sm text-gray-700">{c.text}</p>
                  <div className="text-xs text-gray-500 mt-1">{c.time}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Ensure all translation keys are present and update any missing ones
// Example translation keys for PostCard (add these to en.json and ar.json):
// postCard.user: "User"
// postCard.viewProfile: "View profile"
// postCard.mood: "Mood"
// postCard.editText: "Edit text"
// postCard.deletePost: "Delete post"
// postCard.editPlaceholder: "Edit your post text…"
// postCard.cancel: "Cancel"
// postCard.saving: "Saving…"
// postCard.save: "Save"
// postCard.likes: "likes"
// postCard.comments: "comments"
// postCard.shares: "shares"
// postCard.like: "Like"
// postCard.unlike: "Unlike"
// postCard.comment: "Comment"
// postCard.share: "Share"
// postCard.save: "Save"
// postCard.unsave: "Unsave"
// postCard.writeComment: "Write a comment..."
// postCard.post: "Post"
// postCard.exampleComment1.author: "Sarah Johnson"
// postCard.exampleComment1.text: "This is amazing! Love it 😍"
// postCard.exampleComment1.time: "2h ago"
// postCard.exampleComment2.author: "Mike Chen"
// postCard.exampleComment2.text: "Great post! Thanks for sharing"
// postCard.exampleComment2.time: "1h ago"
// postCard.exampleComment3.author: "Emma Wilson"
// postCard.exampleComment3.text: "Can't wait to try this out myself!"
// postCard.exampleComment3.time: "45m ago"
