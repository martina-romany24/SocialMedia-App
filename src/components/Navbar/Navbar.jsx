// src/components/Navbar/Navbar.jsx
import React from "react";
import { Globe, Moon, Bell } from "lucide-react";
import { useTranslation } from "react-i18next";

// eslint-disable-next-line no-unused-vars
const Navbar = ({ darkMode, toggleDarkMode }) => {
  const { i18n, t } = useTranslation();
  const handleLangSwitch = () => {
    i18n.changeLanguage(i18n.language === "en" ? "ar" : "en");
  };
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200 backdrop-blur-sm">
      <div className="w-full px-3 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* -------- Search Field (نفس الشكل) -------- */}
          <div className="flex flex-1 min-w-0 justify-start">
            <div className="relative w-full sm:w-72 md:w-80 lg:w-96">
              <input
                type="text"
                placeholder="Search posts, people, hashtags..."
                className="
                  w-full
                  pl-9 pr-3 py-2
                  rounded-full
                  bg-gray-100
                  text-sm
                  placeholder-gray-500
                  text-gray-900
                  focus:outline-none focus:ring-2 focus:ring-orange-500
                "
                aria-label="Search"
              />
              {/* Icon على الشمال */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                />
              </svg>
            </div>
          </div>

          {/* -------- Icons -------- */}
          <div className="flex items-center space-x-0 sm:space-x-0 pl-2">
            <button
              onClick={handleLangSwitch}
              className="p-0 rounded-full hover:bg-gray-100 mx-2 transition-colors flex items-center"
              aria-label="Language & region"
              title="Language & region"
            >
              <Globe className="w-3 h-3 md:w-5 md:h-5 text-gray-700" />
              <span className="ml-1 text-xs font-semibold">{i18n.language === "en" ? t("arabic", "العربية") : t("english", "English")}</span>
            </button>

            <button
              onClick={toggleDarkMode}
              className="p-0 rounded-full hover:bg-gray-100 mx-2 transition-colors"
              aria-label="Toggle dark mode"
              title="Dark mode"
            >
              <Moon className="w-3 h-3 md:w-5 md:h-5 text-gray-700" />
            </button>

            <button
              className="relative p-0 rounded-full hover:bg-gray-100 mx-2 transition-colors"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell className="w-3 h-3 md:w-5 md:h-5 text-gray-700" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
