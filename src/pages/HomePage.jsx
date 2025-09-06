// src/pages/HomePage.jsx
import React from "react";
import { useTranslation } from "react-i18next";
import Stories from "../components/Stories/Stories";
import CreatePost from "../components/CreatePost/CreatePost";

export default function HomePage({ darkMode, posts }) {
  const { i18n, t } = useTranslation();
  const handleLangSwitch = () => {
    i18n.changeLanguage(i18n.language === "en" ? "ar" : "en");
  };
  return (
    <>
      <div className="flex justify-end mb-4">
        <button
          onClick={handleLangSwitch}
          className="px-4 py-2 rounded bg-orange-500 text-white font-semibold hover:bg-orange-600 transition"
        >
          {i18n.language === "en" ? t("arabic", "العربية") : t("english", "English")}
        </button>
      </div>
      <Stories darkMode={darkMode} />
      <CreatePost darkMode={darkMode} />
      {posts}
    </>
  );
}
