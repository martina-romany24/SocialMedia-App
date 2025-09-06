// src/layouts/AppLayout.jsx
import React from "react";
import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar/Navbar";
import LeftSidebar from "../components/LeftSidebar/LeftSidebar";
import RightSidebar from "../components/RightSidebar/RightSidebar";
import BottomNav from "../components/LeftSidebar/BottomNav";
import { useTranslation } from "react-i18next";

export default function AppLayout({ darkMode, toggleDarkMode }) {
  const { i18n } = useTranslation();
  const dir = i18n.language === "ar" ? "rtl" : "ltr";
  return (
    <div dir={dir} className={dir === "rtl" ? "rtl" : "ltr"}>
      <Navbar darkMode={darkMode} toggleDarkMode={toggleDarkMode} />
      <div className="pt-16 h-screen ">
        <div className="mx-auto  h-full  sm:px-6">
          <div className="flex gap-4 sm:gap-6 h-full min-h-0">
            <aside className="hidden lg:flex w-64 shrink-0 sticky top-16 h-[calc(100vh-4rem)] overflow-hidden">
              <LeftSidebar />
            </aside>
            <main className="flex-1 min-w-0 h-[calc(100vh-4rem)] xl:ml-8 ">
              <div className="scroll-area h-full  overscroll-contain">
                <div className="mx-auto w-full  px-0 py-4">
                  <Outlet />
                </div>
              </div>
            </main>
            <aside className="hidden xl:flex w-80 shrink-0 sticky top-16 h-[calc(100vh-4rem)] overflow-hidden">
              <RightSidebar />
            </aside>
          </div>
        </div>
      </div>
      {/* Bottom nav على الموبايل */}
      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}
