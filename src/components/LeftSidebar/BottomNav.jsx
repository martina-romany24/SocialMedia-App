/* eslint-disable no-unused-vars */
import React from "react";
import { NavLink } from "react-router-dom";
import { Home, User, TrendingUp, MessageCircle,Bookmark ,Users,Search, Settings } from "lucide-react";

const tabs = [
  { to: "/home", icon: Home, label: "Home" },
  { to: "/profile", icon: User, label: "Profile" },
  { to: "/messages", icon: MessageCircle, label: "Messages" },
  { to: "/saved-posts", icon: Bookmark, label: "Saved Posts" },
  { to: "/settings", icon: Settings, label: "Settings" },
];
 

export default function BottomNav() {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 md:pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto max-w-3xl grid grid-cols-5">
       
        {tabs.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/home"}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center py-2 text-xs
               ${isActive ? "text-orange-600" : "text-gray-500"}`
            }
          >
            <Icon className="w-5 h-5 mb-0.5" />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
