import React, { useEffect, useMemo, useRef, useState } from "react";
import { Plus, X, Upload, Image, Video, Trash } from "lucide-react";
import api from "../../utils/api";
import { useTranslation } from "react-i18next";

export default function Stories({ darkMode }) {
  const { t } = useTranslation();
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [userStories, setUserStories] = useState([]);
  const [otherStories, setOtherStories] = useState([]);
  const [loadState, setLoadState] = useState({ loading: true, error: "" });
  const [uploadState, setUploadState] = useState({ uploading: false, error: "" });
  const fileInputRef = useRef(null);

  const normalizeStories = (payload) => {
    const candidates = [
      payload?.stories,
      payload?.data?.stories,
      payload?.data,
      Array.isArray(payload) ? payload : null,
      payload,
    ];
    const raw = candidates.find(Array.isArray) || [];
    return raw.map((s, idx) => {
      const id = s.id || s._id || s.storyId || `${s?.user?._id || "story"}-${idx}`;
      const owner = s.user || s.owner || s.author || {};
      const name = owner.username || owner.name || owner.fullName || "User";
      const mediaUrl = s.mediaUrl || s.url || s.source || s.fileUrl || s.secure_url || s.previewUrl || "";
      const mime = s.mimeType || s.mimetype || s.type || "";
      const isVideo = mime.startsWith("video/") || /\.mp4$|\.mov$|\.webm$/i.test(mediaUrl);
      const isUserStory = Boolean(s.isMine || s.isUserStory || (owner.isMe && owner.isMe === true));
      return {
        id,
        name,
        isUserStory,
        mediaUrl,
        isVideo,
        createdAt: s.createdAt || s.created_at || Date.now(),
      };
    });
  };

  const stories = useMemo(() => {
    return [{ id: "add", name: "Add Story", isAdd: true }, ...userStories, ...otherStories];
  }, [userStories, otherStories]);

  useEffect(() => {
    let cancelled = false;
    const fetchStories = async () => {
      setLoadState({ loading: true, error: "" });
      try {
        const res = await api.get("/api/stories/friends-stories");
        const list = normalizeStories(res?.data);
        if (!cancelled) {
          const mine = list.filter((s) => s.isUserStory);
          const others = list.filter((s) => !s.isUserStory);
          setUserStories(mine);
          setOtherStories(others);
          setLoadState({ loading: false, error: "" });
        }
      } catch (err) {
        if (!cancelled) {
          setLoadState({
            loading: false,
            error: err?.response?.data?.message || err?.message || "Failed to load stories",
          });
        }
      }
    };
    fetchStories();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAddStoryClick = () => setShowUploadModal(true);

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const kind = file.type.split("/")[0];
    if (kind !== "image" && kind !== "video") {
      alert("Please select an image or video file");
      return;
    }
    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleUploadClick = () => fileInputRef.current?.click();

  const resetModal = () => {
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  };

  const handleCloseModal = () => {
    setShowUploadModal(false);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
  };

  const handlePublishStory = async () => {
    if (!selectedFile) return;
    try {
      setUploadState({ uploading: true, error: "" });
      const fd = new FormData();
      fd.append("media", selectedFile, selectedFile.name);
      fd.append("file", selectedFile, selectedFile.name);
      fd.append("story", selectedFile, selectedFile.name);
      fd.append("kind", selectedFile.type.startsWith("video/") ? "video" : "image");
      const res = await api.post("/api/stories", fd);
      const newStoryData = res?.data?.story || res?.data;
      if (newStoryData) {
        const [newStory] = normalizeStories([newStoryData]);
        const ensured = { ...newStory, isUserStory: true };
        setUserStories((prev) => [ensured, ...prev]);
      }
      setShowUploadModal(false);
      resetModal();
      setUploadState({ uploading: false, error: "" });
    } catch (err) {
      setUploadState({
        uploading: false,
        error: err?.response?.data?.message || err?.message || "Failed to publish story",
      });
    }
  };

  const handleDeleteStory = async (storyId) => {
    if (!window.confirm("Are you sure you want to delete this story?")) return;
    try {
      await api.delete(`/api/stories/${storyId}`);
      setUserStories((prev) => prev.filter((s) => s.id !== storyId));
    } catch (err) {
      alert(err?.response?.data?.message || err?.message || "Failed to delete story");
    }
  };

  const isVideo = selectedFile?.type.startsWith("video/");

  return (
    <>
      <div
        className={`${darkMode ? "bg-gray-800" : "bg-white"} rounded-2xl p-6 mb-6 shadow-lg border ${
          darkMode ? "border-gray-700" : "border-gray-200"
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">{t("stories", "Stories")}</h2>
          <div className="flex space-x-2">
            <button className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
              <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
            </button>
            <button className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
              <div className="w-2 h-2 bg-gray-600 rounded-full"></div>
            </button>
          </div>
        </div>

        {loadState.error && <div className="mb-3 text-sm text-red-500">{loadState.error}</div>}

        <div className="flex space-x-4 overflow-x-auto pb-2" dir="ltr">
          {stories.length === 1 && !loadState.loading && (
            <div className="text-gray-500 text-center w-full mt-4">
              <p>{t("no_stories", "No stories to show. Add your first story!")}</p>
            </div>
          )}
          {stories.map((story) => (
            <div key={story.id} className="flex-shrink-0">
              {story.isAdd ? (
                <div
                  onClick={handleAddStoryClick}
                  className={`w-20 h-28 ${
                    darkMode ? "bg-gray-700" : "bg-gray-100"
                  } rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:scale-105 transition-transform border-2 border-dashed ${
                    darkMode ? "border-gray-600" : "border-gray-300"
                  }`}
                >
                  <Plus className="w-6 h-6 text-purple-500 mb-2" />
                  <span className="text-xs text-center font-medium">{t("add_story", "Add Story")}</span>
                </div>
              ) : (
                <div className="cursor-pointer hover:scale-105 transition-transform relative group">
                  <div
                    className={`w-20 h-28 rounded-2xl flex items-center justify-center text-2xl mb-2 relative overflow-hidden ${
                      story.isUserStory ? "bg-black" : story.color || "bg-gray-200"
                    }`}
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                    {story.mediaUrl ? (
                      story.isVideo ? (
                        <video
                          src={story.mediaUrl}
                          className="w-full h-full object-cover absolute inset-0"
                          muted
                          playsInline
                        />
                      ) : (
                        <img
                          src={story.mediaUrl}
                          alt="story"
                          className="w-full h-full object-cover absolute inset-0"
                          loading="lazy"
                        />
                      )
                    ) : (
                      <span className="relative z-10">{story.avatar}</span>
                    )}
                    {story.isUserStory && (
                      <div className="absolute bottom-1 right-1 w-4 h-4 bg-purple-500 rounded-full border-2 border-white"></div>
                    )}
                  </div>
                  <p className="text-xs text-center font-medium truncate w-20">{story.name}</p>
                  {story.isUserStory && (
                    <button
                      onClick={() => handleDeleteStory(story.id)}
                      className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`${darkMode ? "bg-gray-800" : "bg-white"} rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold">Add to Story</h3>
              <button
                onClick={() => {
                  if (!uploadState.uploading) handleCloseModal();
                }}
                className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
                disabled={uploadState.uploading}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {!selectedFile ? (
              <div className="space-y-4">
                <button
                  onClick={handleUploadClick}
                  className={`w-full p-6 border-2 border-dashed ${
                    darkMode ? "border-gray-600 bg-gray-700" : "border-gray-300 bg-gray-50"
                  } rounded-2xl flex flex-col items-center justify-center hover:bg-opacity-80 transition-colors`}
                >
                  <Upload className="w-12 h-12 text-purple-500 mb-3" />
                  <p className="text-lg font-medium mb-2">Upload Photo or Video</p>
                  <p className="text-sm text-gray-500 text-center">Click to browse your files</p>
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handleUploadClick}
                    className={`p-4 ${darkMode ? "bg-gray-700" : "bg-gray-100"} rounded-xl flex flex-col items-center hover:scale-105 transition-transform`}
                  >
                    <Image className="w-8 h-8 text-blue-500 mb-2" />
                    <span className="text-sm font-medium">Photo</span>
                  </button>
                  <button
                    onClick={handleUploadClick}
                    className={`p-4 ${darkMode ? "bg-gray-700" : "bg-gray-100"} rounded-xl flex flex-col items-center hover:scale-105 transition-transform`}
                  >
                    <Video className="w-8 h-8 text-green-500 mb-2" />
                    <span className="text-sm font-medium">Video</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative rounded-2xl overflow-hidden bg-black">
                  {isVideo ? (
                    <video src={previewUrl} controls className="w-full h-64 object-cover" />
                  ) : (
                    <img src={previewUrl} alt="Preview" className="w-full h-64 object-cover" />
                  )}
                  <button
                    onClick={() => {
                      if (uploadState.uploading) return;
                      setSelectedFile(null);
                      if (previewUrl) URL.revokeObjectURL(previewUrl);
                      setPreviewUrl(null);
                    }}
                    className="absolute top-2 right-2 p-2 bg-black bg-opacity-50 rounded-full text-white hover:bg-opacity-70 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className={`p-3 ${darkMode ? "bg-gray-700" : "bg-gray-100"} rounded-xl`}>
                  <p className="text-sm font-medium truncate">{selectedFile.name}</p>
                  <p className="text-xs text-gray-500">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • {isVideo ? "Video" : "Image"}
                  </p>
                </div>
                {uploadState.error && <p className="text-sm text-red-500">{uploadState.error}</p>}
                <div className="flex space-x-3">
                  <button
                    onClick={() => {
                      if (uploadState.uploading) return;
                      setSelectedFile(null);
                      if (previewUrl) URL.revokeObjectURL(previewUrl);
                      setPreviewUrl(null);
                    }}
                    className={`flex-1 py-3 px-4 ${
                      darkMode ? "bg-gray-700" : "bg-gray-200"
                    } rounded-xl font-medium hover:opacity-80 transition-opacity disabled:opacity-50`}
                    disabled={uploadState.uploading}
                  >
                    Change File
                  </button>
                  <button
                    onClick={handlePublishStory}
                    className="flex-1 py-3 px-4 bg-purple-500 text-white rounded-xl font-medium hover:bg-purple-600 transition-colors disabled:opacity-50"
                    disabled={uploadState.uploading}
                  >
                    {uploadState.uploading ? "Sharing..." : "Share Story"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        onChange={handleFileSelect}
        className="hidden"
      />
    </>
  );
}
