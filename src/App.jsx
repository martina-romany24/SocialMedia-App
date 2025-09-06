// src/App.jsx
import React, { useEffect, useCallback } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import AppLayout from "./layouts/AppLayout";
import { Toaster } from "react-hot-toast";
import Stories from "./components/Stories/Stories";
import CreatePost from "./components/CreatePost/CreatePost";
import Profile from "./components/Profile/Profile.jsx";
import ProfileSettings from "./components/ProfileSettings/ProfileSettings.jsx";
import Friends from "./pages/Friends.jsx";
import FriendProfile from "./pages/FriendsProfile.jsx";
import {
  Login,
  Signup,
  ForgotPassword,
  VerifyEmail,
  OTP,
} from "./components/Auth";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";
import SavedPosts from "./pages/SavedPosts.jsx";
import SearchPage from "./pages/SeachPage.jsx";
import Message from "./pages/Message.jsx";

/* ---------- صفحات بسيطة ---------- */
const HomePage = () => (
  <>
    <Stories />
    <CreatePost />
  </>
);

const Page = ({ title, children }) => (
  <div className="w-full max-w-3xl mx-auto p-6">
    <h2 className="text-2xl font-semibold mb-4 text-gray-900">{title}</h2>
    {children || <p className="text-gray-600">Content</p>}
  </div>
);

export default function App() {
  // تحميل تفضيل الدارك/لايت عند بدء التشغيل
  useEffect(() => {
    const root = document.documentElement; // <html>
    try {
      const saved = localStorage.getItem("theme");
      if (saved === "dark") root.classList.add("dark");
      else if (saved === "light") root.classList.remove("dark");
      else if (
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches
      ) {
        root.classList.add("dark");
      }
    } catch { /* empty */ }
  }, []);

  // تبديل كلاس dark على <html> + حفظ الاختيار
  const toggleDarkMode = useCallback(() => {
    const root = document.documentElement;
    const isDark = root.classList.toggle("dark");
    try {
      localStorage.setItem("theme", isDark ? "dark" : "light");
    } catch { /* empty */ }
  }, []);

  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Auth */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/otp" element={<OTP />} />

          {/* Redirect root to /home */}
          <Route path="/" element={<Navigate to="/home" replace />} />

          {/* Protected layout (المحتوى في النص + سايدبارز sticky) */}
          <Route element={<AppLayout toggleDarkMode={toggleDarkMode} />}>
            <Route element={<ProtectedRoute />}>
              <Route path="/home" element={<HomePage />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/friends/:id" element={<FriendProfile />} />
              <Route path="/trending" element={<Page title="Trending" />} />
              <Route path="/messages" element={<Message />} />
              <Route path="/saved-posts" element={<SavedPosts />} />
              <Route path="/friends" element={<Friends />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/settings" element={<ProfileSettings />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
        <Toaster position="top-right" />
      </Router>
    </AuthProvider>
  );
}
