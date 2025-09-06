/* eslint-disable no-unused-vars */
import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Home, User, TrendingUp, MessageCircle, Bookmark, Users, Search, Settings, LogOut,
} from "lucide-react";
import api from "../../utils/api"; 

const nav = [
  { icon: Home, label: "sidebar.home", path: "/home" },
  { icon: User, label: "sidebar.profile", path: "/profile" },
  // { icon: TrendingUp, label: "sidebar.trending", path: "/trending" },
  { icon: MessageCircle, label: "sidebar.messages", path: "/messages" },
  { icon: Bookmark, label: "sidebar.savedPosts", path: "/saved-posts" },
  { icon: Users, label: "sidebar.friends", path: "/friends" },
  { icon: Search, label: "sidebar.search", path: "/search" },
  { icon: Settings, label: "sidebar.settings", path: "/settings" },
];

const LeftSidebar = ({ darkMode }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // eslint-disable-next-line no-unused-vars
  const [loading, setLoading] = useState(false);

  // نفس المفتاح المستخدم في utils/api
  const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "authToken";

  const clearAuthAndGo = () => {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.clear();
    navigate("/login", { replace: true });
  };

  // eslint-disable-next-line no-unused-vars
  const handleLogout = async () => {
    try {
      setLoading(true);

      // لو مفيش توكن—اعتبره Logged out بالفعل
      if (!localStorage.getItem(TOKEN_KEY)) return clearAuthAndGo();

      // ✅ نفس أسلوب النداء: relative path يعتمد على baseURL من instance
      await api.post("/api/auth/logout");

      clearAuthAndGo();
    } catch (err) {
      console.error(err);
      // رسالة أوضح لو السيرفر بيرجع body
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        t("sidebar.logoutFailed");
      alert(msg);
      // حتى لو فشل، يفضل ننضف ونوجّه المستخدم برضه
      clearAuthAndGo();
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside
      className={`fixed left-0 top-16 bottom-0 w-60 overflow-y-auto border-r ${
        darkMode ? "bg-white border-gray-200" : "bg-white border-gray-200"
      } hidden md:flex md:flex-col`}
    >
      {/* Brand */}
      <div className="px-6 pt-6 pb-2 flex flex-col items-center">
        <div className="w-10 h-10 rounded-full bg-orange-500 flex items-center justify-center shadow-lg">
          <span className="text-white font-bold text-sm">S</span>
        </div>
        <div className="mt-2 text-3xl font-semibold text-orange-500">
          ConnectFlow
        </div>
      </div>
  
      {/* Navigation */}
      <nav className="mt-6 px-3 space-y-1">
       
        {nav.map(({ icon: Icon, label, path }) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/home"}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all my-4 ${
                isActive
                  ? "bg-orange-50 text-gray-900"
                  : "text-gray-800 hover:bg-gray-100"
              }`
            }
          >
            <Icon className="w-5 h-5" />
            <span className="font-medium">{t(label)}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default LeftSidebar;
