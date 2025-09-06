// src/pages/ProfileSettings.jsx
import React, { useEffect, useMemo, useState } from "react";
import {
  User,
  Camera,
  ChevronDown,
  X,
  LogOut,
  Eye,
  EyeOff,
  Lock,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import { useTranslation } from "react-i18next";

const FALLBACK_AVATAR =
  "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=240&h=240&fit=crop&crop=face";
const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1557683316-973673baf926?w=1200&h=360&fit=crop";

const moods = [
  { value: "Cool", emoji: "😎" },
  { value: "Happy", emoji: "😊" },
  { value: "Excited", emoji: "🚀" },
  { value: "Focused", emoji: "🎯" },
  { value: "Creative", emoji: "🎨" },
  { value: "Relaxed", emoji: "😌" },
  { value: "Thoughtful", emoji: "🤔" },
];

export default function ProfileSettings() {
  const { t } = useTranslation();

  const API_BASE = useMemo(
    () => import.meta.env.VITE_API_BASE_URL || "{{url}}",
    []
  );

  // ====== Router + Auth (Logout)
  const navigate = useNavigate();
  const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "authToken";
  const [loggingOut, setLoggingOut] = useState(false);

  const [pwd, setPwd] = useState({
    oldPassword: "",
    password: "",
    confirmPassword: "",
  });
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdError, setPwdError] = useState("");
  const [pwdSuccess, setPwdSuccess] = useState("");
  const [showPwd, setShowPwd] = useState({
    old: false,
    new: false,
    confirm: false,
  });

  const [freezing, setFreezing] = useState(false);
  const [freezeError, setFreezeError] = useState("");
  const [freezeSuccess, setFreezeSuccess] = useState("");

  const onFreezeProfile = async () => {
    setFreezeError("");
    setFreezeSuccess("");

    if (!window.confirm("Freeze your profile? You can unfreeze later.")) return;

    setFreezing(true);
    const token = localStorage.getItem(TOKEN_KEY);

    try {
      // Try PATCH first, fall back to POST if your backend uses that
      try {
        await api.patch(
          "/api/users/freeze-profile",
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );
      } catch (e1) {
        if (e1?.response?.status === 405 || e1?.response?.status === 404) {
          await api.post(
            "/api/users/freeze-profile",
            {},
            {
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            }
          );
        } else {
          throw e1;
        }
      }

      setFreezeSuccess("Profile frozen. You’ll be signed out.");
      // Optional: log the user out / redirect after success
      clearAuthAndGo?.();
    } catch (e) {
      const msg =
        e?.response?.data?.message || e?.message || "Failed to freeze profile.";
      setFreezeError(msg);
    } finally {
      setFreezing(false);
    }
  };

  const onUpdatePassword = async () => {
    setPwdError("");
    setPwdSuccess("");
    setPwdSaving(true);

    try {
      const passwordRegex =
        /^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$ %^&*-]).{8,}$/;

      if (!pwd.oldPassword.trim()) {
        throw new Error("validation error\n- Old password is required");
      }
      if (!passwordRegex.test(pwd.password)) {
        throw new Error(
          "validation error\n- New password must be at least 8 chars and include upper, lower, number, and special character"
        );
      }
      if (pwd.password !== pwd.confirmPassword) {
        throw new Error("validation error\n- Passwords do not match");
      }

      const body = {
        oldPassword: pwd.oldPassword,
        password: pwd.password,
        confirmPassword: pwd.confirmPassword,
      };

      try {
        await api.patch("/api/users/update-password", body, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem(
              import.meta.env.VITE_TOKEN_KEY || "authToken"
            )}`,
          },
        });
      } catch (e1) {
        if (e1?.response?.status === 405 || e1?.response?.status === 404) {
          await api.post("/api/users/update-password", body);
        } else {
          throw e1;
        }
      }

      setPwdSuccess("Password updated successfully.");
      setPwd({ oldPassword: "", password: "", confirmPassword: "" });
    } catch (e) {
      const payload = e?.response?.data;
      const msgs = collectErrorMessages?.(payload) || [];
      const title =
        payload?.message || e.message || "Failed to update password.";
      setPwdError(
        msgs.length ? [title, ...msgs.map((m) => `- ${m}`)].join("\n") : title
      );
    } finally {
      setPwdSaving(false);
    }
  };

  const clearAuthAndGo = () => {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.clear();
    navigate("/login", { replace: true });
  };

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      if (!localStorage.getItem(TOKEN_KEY)) return clearAuthAndGo();
      await api.post("/api/auth/logout");
      clearAuthAndGo();
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Logout failed. Please try again.";
      alert(msg);
      clearAuthAndGo();
    } finally {
      setLoggingOut(false);
    }
  };

  // ====== UI state
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isMoodOpen, setIsMoodOpen] = useState(false);

  // ====== form state
  const [form, setForm] = useState({
    displayName: "",
    username: "",
    email: "",
    website: "",
    bio: "",
    phone: "",
    address: "",
    birthday: "",
    mood: "Cool",
    // social links (each optional)
    tiktok: "",
    instagram: "",
    facebook: "",
    github: "",
    twitter: "",
  });

  // images
  const [profileImageUrl, setProfileImageUrl] = useState(FALLBACK_AVATAR);
  const [coverImageUrl, setCoverImageUrl] = useState(FALLBACK_COVER);
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [coverImageFile, setCoverImageFile] = useState(null);

  // ===== helpers =====
  const absolutize = React.useCallback(
    (url) => {
      if (!url) return "";
      if (url.startsWith("http")) return url;
      const clean = url.replace(/^\/+/, "");
      return `${API_BASE}/${clean}`;
    },
    [API_BASE]
  );

  const appendIf = (fd, key, val) => {
    if (val === undefined || val === null) return;
    const s = String(val).trim();
    if (s !== "") fd.append(key, s);
  };
  const setIf = (obj, key, val) => {
    if (val === undefined || val === null) return;
    const s = String(val).trim();
    if (s !== "") obj[key] = s;
  };

  // Keep spaces; collapse multiple to single; allow letters/digits/_ . - and space; max 20
  const sanitizeUsername = (u) =>
    String(u || "")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/[^\p{L}\p{N}_.\- ]/gu, "")
      .slice(0, 20);

  const normalizeDate = (d) => (d ? String(d).slice(0, 10) : "");
  const birthdayOk = (d) => !d || /^\d{4}-\d{2}-\d{2}$/.test(normalizeDate(d));

  // Collect error messages from any backend payload
  const collectErrorMessages = (payload) => {
    const out = new Set();
    const push = (msg) => {
      if (!msg) return;
      const s = String(msg).trim();
      if (s) out.add(s);
    };
    const walk = (node, key = "") => {
      if (node == null) return;
      if (
        typeof node === "string" ||
        typeof node === "number" ||
        typeof node === "boolean"
      ) {
        push(node);
        return;
      }
      if (Array.isArray(node)) {
        node.forEach((v) => walk(v, key));
        return;
      }
      if (typeof node === "object") {
        if (typeof node.message === "string") push(node.message);
        if (typeof node.msg === "string") push(node.msg);
        if (typeof node.error === "string") push(node.error);
        for (const [k, v] of Object.entries(node)) {
          if (typeof v === "string" && k !== "stack" && k !== "name") {
            push(`${k}: ${v}`);
          } else if (Array.isArray(v) || typeof v === "object") {
            walk(v, k);
          }
        }
      }
    };
    if (payload?.details) walk(payload.details, "details");
    if (payload?.errors) walk(payload.errors, "errors");
    if (payload?.error) walk(payload.error, "error");
    if (payload?.message && typeof payload.message === "string") {
      out.delete(payload.message);
      return [payload.message, ...out];
    }
    return Array.from(out);
  };

  // ====== load profile
  useEffect(() => {
    let cancelled = false;
    const fetchProfile = async () => {
      setLoading(true);
      setError("");
      setSuccess("");
      try {
        const { data } = await api.get("/api/users/profile");
        if (cancelled) return;

        const user = data?.user || data?.data?.user || {};
        const avatarUrl = user?.profileImage?.url || user?.avatar || "";
        const coverUrl = user?.coverImage?.url || user?.cover || "";
        const social = user?.socialLinks || {};

        setForm((p) => ({
          ...p,
          displayName: user.username || "",
          username: user.username || "",
          email: user.email || "",
          website: user.website || "",
          bio: user.bio || "",
          phone: user.phone || "",
          address: user.address || "",
          birthday: user.birthday ? String(user.birthday).slice(0, 10) : "",
          mood: user?.status || p.mood || "Cool",
          tiktok: social.tiktok || user?.tiktok || "",
          instagram: social.instagram || "",
          facebook: social.facebook || "",
          github: social.github || "",
          twitter: social.twitter || social.x || "",
        }));

        setProfileImageUrl(absolutize(avatarUrl) || FALLBACK_AVATAR);
        setCoverImageUrl(absolutize(coverUrl) || FALLBACK_COVER);
      } catch (e) {
        setError(
          e?.response?.data?.message || e?.message || "Failed to load profile"
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchProfile();
    return () => {
      cancelled = true;
    };
  }, [API_BASE, absolutize]);

  const onChange = (key, value) =>
    setForm((p) => ({
      ...p,
      [key]: value,
    }));

  const onPickProfile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setProfileImageFile(f);
    setProfileImageUrl(URL.createObjectURL(f));
  };

  const onPickCover = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setCoverImageFile(f);
    setCoverImageUrl(URL.createObjectURL(f));
  };

  const removeProfileImage = () => {
    setProfileImageFile(null);
    setProfileImageUrl(FALLBACK_AVATAR);
  };

  const removeCoverImage = () => {
    setCoverImageFile(null);
    setCoverImageUrl(FALLBACK_COVER);
  };

  // ===== save
  const onSave = async () => {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const sanitizedUsername = sanitizeUsername(form.username);
      if (sanitizedUsername.length < 3) {
        throw new Error(
          "validation error\n- username must be at least 3 characters (letters/digits/._- and spaces)"
        );
      }
      if (!birthdayOk(form.birthday)) {
        throw new Error("validation error\n- birthday must be YYYY-MM-DD");
      }

      const hasFiles = !!profileImageFile || !!coverImageFile;

      // Build socialLinks (all fields optional — we only send the ones with values)
      const socialLinks = {
        tiktok: String(form.tiktok || "").trim(),
        instagram: String(form.instagram || "").trim(),
        facebook: String(form.facebook || "").trim(),
        github: String(form.github || "").trim(),
        twitter: String(form.twitter || "").trim(), // X
      };
      const hasAnySocial = Object.values(socialLinks).some(Boolean);

      if (hasFiles) {
        // multipart with files
        const fd = new FormData();
        appendIf(fd, "username", sanitizedUsername);
        appendIf(fd, "bio", form.bio);
        appendIf(fd, "phone", form.phone);
        appendIf(fd, "address", form.address);
        appendIf(fd, "birthday", normalizeDate(form.birthday));
        appendIf(fd, "status", form.mood);

        // IMPORTANT: send a JSON string only when there are links.
        if (hasAnySocial) {
          fd.append("socialLinks", JSON.stringify(socialLinks));
        }

        if (profileImageFile) fd.append("profileImage", profileImageFile);
        if (coverImageFile) fd.append("coverImage", coverImageFile);

        try {
          await api.patch("/api/users/update-profile", fd);
        } catch (e1) {
          if (e1?.response?.status === 405 || e1?.response?.status === 404) {
            await api.post("/api/users/update-profile", fd);
          } else {
            throw e1;
          }
        }
      } else {
        // plain JSON (server already expects object types here)
        const payload = {};
        setIf(payload, "username", sanitizedUsername);
        setIf(payload, "bio", form.bio);
        setIf(payload, "phone", form.phone);
        setIf(payload, "address", form.address);
        setIf(payload, "birthday", normalizeDate(form.birthday));
        setIf(payload, "status", form.mood);
        if (hasAnySocial) payload.socialLinks = socialLinks;

        try {
          await api.patch("/api/users/update-profile", payload);
        } catch (e1) {
          if (e1?.response?.status === 405 || e1?.response?.status === 404) {
            await api.post("/api/users/update-profile", payload);
          } else {
            throw e1;
          }
        }
      }

      setSuccess("Profile updated successfully.");

      // refresh
      const { data } = await api.get("/api/users/profile");
      const user = data?.user || data?.data?.user || {};
      const avatarUrl = user?.profileImage?.url || user?.avatar || "";
      const coverUrl = user?.coverImage?.url || user?.cover || "";
      const social = user?.socialLinks || {};

      setProfileImageUrl(absolutize(avatarUrl) || profileImageUrl);
      setCoverImageUrl(absolutize(coverUrl) || coverImageUrl);
      setProfileImageFile(null);
      setCoverImageFile(null);
      setForm((p) => ({
        ...p,
        displayName: user.username || p.displayName,
        username: user.username || p.username,
        email: user.email || p.email,
        bio: user.bio ?? p.bio,
        phone: user.phone ?? p.phone,
        address: user.address ?? p.address,
        birthday: user.birthday
          ? String(user.birthday).slice(0, 10)
          : p.birthday,
        mood: user?.status || p.mood,
        tiktok: social.tiktok || user?.tiktok || p.tiktok,
        instagram: social.instagram || p.instagram,
        facebook: social.facebook || p.facebook,
        github: social.github || p.github,
        twitter: social.twitter || social.x || p.twitter,
      }));
    } catch (e) {
      const payload = e?.response?.data;
      const msgs = collectErrorMessages(payload);
      const title =
        payload?.message || e.message || "Failed to update profile.";
      const composed = msgs.length
        ? [title, ...msgs.map((m) => `- ${m}`)].join("\n")
        : title;
      setError(composed);
    } finally {
      setSaving(false);
    }
  };

  // === UI
  return (
    <div className="min-h-screen md:p-4 w-full">
      <div className="md:max-w-4xl mx-auto">
        <div className="rounded-2xl shadow-lg p-8 mb-8">
          <div className="flex items-center gap-3 mb-6">
            <User className="w-6 h-6 text-orange-600" />
            <h3 className="text-2xl font-bold text-gray-900">
              {t("profile_information", "Profile Information")}
            </h3>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 text-red-700 px-3 py-2 text-sm whitespace-pre-line">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 px-3 py-2 text-sm">
              {success}
            </div>
          )}

          {/* Cover uploader */}
          <div className="mb-8">
            <div className="relative h-40 sm:h-48 w-full rounded-xl overflow-hidden bg-gray-100 border border-gray-200">
              <img
                src={coverImageUrl || FALLBACK_COVER}
                alt="Cover"
                className="w-full h-full object-cover"
              />
              <label className="absolute bottom-3 right-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-orange-600 text-white text-sm cursor-pointer hover:bg-orange-700 transition">
                <Camera className="w-4 h-4" />
                {t("change_cover", "Change cover")}
                <input
                  type="file"
                  accept="image/*"
                  onChange={onPickCover}
                  className="hidden"
                />
              </label>

              {coverImageUrl && (
                <button
                  onClick={removeCoverImage}
                  type="button"
                  className="absolute top-3 right-3 p-1.5 rounded-full bg-orange-500 border"
                  title={t("remove", "Remove")}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Avatar + upload */}
          <div className="flex items-start gap-6 mb-8">
            <div className="relative">
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-gray-200 shadow-sm bg-gray-100">
                <img
                  src={profileImageUrl}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              </div>
              <label className="absolute -bottom-1 -right-1 w-8 h-8 bg-orange-600 rounded-full flex items-center justify-center border-2 border-white cursor-pointer hover:bg-orange-700 transition-colors">
                <Camera className="w-4 h-4 text-white" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={onPickProfile}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <div>
                <h3 className="font-medium text-gray-900 mb-1">
                  {t("profile_picture", "Profile Picture")}
                </h3>
                <p className="text-sm text-gray-500">
                  {t("update_profile_picture", "Update your profile picture")}
                </p>
              </div>

              <div className="flex gap-3">
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={onPickProfile}
                    className="hidden"
                  />
                </label>

                <button
                  onClick={removeProfileImage}
                  type="button"
                  className="px-4 py-2 text-gray-600 text-sm border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                >
                  {t("remove", "Remove")}
                </button>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t("display_name", "Display Name")}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => onChange("username", e.target.value)}
                  className="w-full pl-3 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t("email", "Email")}
              </label>
              <input
                type="email"
                value={form.email}
                disabled
                className="w-full px-4 py-3 border border-gray-200 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t("phone", "Phone")}
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => onChange("phone", e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t("address", "Address")}
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => onChange("address", e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t("birthday", "Birthday")}
              </label>
              <input
                type="date"
                value={form.birthday}
                onChange={(e) => onChange("birthday", e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t("current_mood", "Current Mood")}
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsMoodOpen((v) => !v)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-colors flex items-center justify-between bg-white"
                >
                  <span className="flex items-center gap-2">
                    <span className="text-lg">
                      {moods.find((m) => m.value === form.mood)?.emoji}
                    </span>
                    {form.mood}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-gray-400 transition-transform ${
                      isMoodOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isMoodOpen && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
                    {moods.map((mood) => (
                      <button
                        type="button"
                        key={mood.value}
                        onClick={() => {
                          onChange("mood", mood.value);
                          setIsMoodOpen(false);
                        }}
                        className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center gap-2 transition-colors first:rounded-t-lg last:rounded-b-lg"
                      >
                        <span className="text-lg">{mood.emoji}</span>
                        {t(`mood_${mood.value.toLowerCase()}`, mood.value)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Social media section (each is optional) */}
            <div className="md:col-span-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t("tiktok", "TikTok")}
                  </label>
                  <input
                    type="text"
                    value={form.tiktok}
                    onChange={(e) => onChange("tiktok", e.target.value)}
                    placeholder="https://www.tiktok.com/@username"
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t("instagram", "Instagram")}
                  </label>
                  <input
                    type="text"
                    value={form.instagram}
                    onChange={(e) => onChange("instagram", e.target.value)}
                    placeholder="https://www.instagram.com/username"
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t("facebook", "Facebook")}
                  </label>
                  <input
                    type="text"
                    value={form.facebook}
                    onChange={(e) => onChange("facebook", e.target.value)}
                    placeholder="https://www.facebook.com/username"
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t("github", "GitHub")}
                  </label>
                  <input
                    type="text"
                    value={form.github}
                    onChange={(e) => onChange("github", e.target.value)}
                    placeholder="https://github.com/username"
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t("twitter", "X (Twitter)")}
                  </label>
                  <input
                    type="text"
                    value={form.twitter}
                    onChange={(e) => onChange("twitter", e.target.value)}
                    placeholder="https://twitter.com/username"
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-colors"
                  />
                </div>
              </div>
            </div>
            {/* /Social media section */}
          </div>

          {/* Bio */}
          <div className="mb-8">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t("bio", "Bio")}
            </label>
            <textarea
              value={form.bio}
              onChange={(e) => onChange("bio", e.target.value)}
              rows={4}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-colors resize-none"
              placeholder={t("bio_placeholder", "Tell us about yourself...")}
            />
            <div className="text-right text-sm text-gray-500 mt-1">
              {form.bio?.length || 0}/500
            </div>
          </div>

          {/* Save + Logout */}
          <div className="flex justify-between items-center">
            <button
              onClick={onSave}
              disabled={saving || loading}
              className="px-8 py-3 bg-orange-600 text-white font-semibold rounded-lg hover:bg-orange-700 disabled:opacity-60 disabled:cursor-not-allowed transform hover:scale-105 transition-all duration-200 shadow-lg w-full"
            >
              {saving
                ? t("saving", "Saving...")
                : t("save_changes", "Save Changes")}
            </button>
          </div>
        </div>

        <div className="rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Lock className="w-5 h-5 text-orange-600" />
            <h4 className="text-lg font-semibold text-gray-900">
              {t("change_password", "Change Password")}
            </h4>
          </div>

          {pwdError && (
            <div className="mb-3 rounded-lg border border-red-200 bg-red-50 text-red-700 px-3 py-2 text-sm whitespace-pre-line">
              {pwdError}
            </div>
          )}
          {pwdSuccess && (
            <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 px-3 py-2 text-sm">
              {pwdSuccess}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Old password */}
            <div className="relative md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t("old_password", "Old Password")}
              </label>
              <input
                type={showPwd.old ? "text" : "password"}
                value={pwd.oldPassword}
                onChange={(e) =>
                  setPwd((p) => ({ ...p, oldPassword: e.target.value }))
                }
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPwd((s) => ({ ...s, old: !s.old }))}
                className="absolute right-3 top-[38px] p-1 text-gray-500"
                aria-label="Toggle old password visibility"
              >
                {showPwd.old ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* New password */}
            <div className="relative md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t("new_password", "New Password")}
              </label>
              <input
                type={showPwd.new ? "text" : "password"}
                value={pwd.password}
                onChange={(e) =>
                  setPwd((p) => ({ ...p, password: e.target.value }))
                }
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPwd((s) => ({ ...s, new: !s.new }))}
                className="absolute right-3 top-[38px] p-1 text-gray-500"
                aria-label="Toggle new password visibility"
              >
                {showPwd.new ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
              <p className="mt-1 text-xs text-gray-500">
                {t(
                  "password_rule",
                  "At least 8 chars, include upper, lower, number, and special character."
                )}
              </p>
            </div>

            {/* Confirm password */}
            <div className="relative md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t("confirm_password", "Confirm Password")}
              </label>
              <input
                type={showPwd.confirm ? "text" : "password"}
                value={pwd.confirmPassword}
                onChange={(e) =>
                  setPwd((p) => ({ ...p, confirmPassword: e.target.value }))
                }
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() =>
                  setShowPwd((s) => ({ ...s, confirm: !s.confirm }))
                }
                className="absolute right-3 top-[38px] p-1 text-gray-500"
                aria-label="Toggle confirm password visibility"
              >
                {showPwd.confirm ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="mt-4">
            <button
              onClick={onUpdatePassword}
              disabled={pwdSaving}
              className="px-6 py-2 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 disabled:opacity-60 w-full"
            >
              {pwdSaving
                ? t("saving", "Saving...")
                : t("update_password", "Update Password")}
            </button>
          </div>
        </div>

        <div className="w-full">
          <h2 className="text-lg font-semibold mb-2 flex items-center ">
            <LogOut className="w-5 h-5 mr-2 text-orange-500" /> Actions
          </h2>
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg text-white transition w-full flex items-center justify-center ${
              loggingOut
                ? "bg-orange-500 opacity-70 cursor-not-allowed duration-500"
                : "bg-orange-500 hover:bg-orange-600 active:scale-[0.99]"
            }`}
            title={t("logout", "Logout")}
          >
            <LogOut className="w-5 h-5" />
            {loggingOut
              ? t("logging_out", "Logging out...")
              : t("logout", "Logout")}
          </button>

          {freezeError && (
            <div className="text-sm text-red-600 whitespace-pre-line">
              {freezeError}
            </div>
          )}
          {freezeSuccess && (
            <div className="text-sm text-emerald-600">{freezeSuccess}</div>
          )}

          <button
            onClick={onFreezeProfile}
            disabled={freezing}
            className="ml-auto px-6 py-2 rounded-lg bg-gray-800 text-white hover:bg-black disabled:opacity-60 mt-10 w-full bg-red-600 flex items-center justify-center gap-2"
          >
            {freezing ? "Freezing..." : "Freeze Profile"}
          </button>
        </div>
      </div>
    </div>
  );
}
