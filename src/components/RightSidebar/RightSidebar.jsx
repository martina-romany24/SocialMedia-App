// src/components/RightSidebar/RightSidebar.jsx
import React, { useEffect, useState } from "react";
import api from "../../utils/api";
import { useTranslation } from "react-i18next";

export default function RightSidebar() {
  const { t } = useTranslation();
  const [user, setUser] = useState(null);
  const [state, setState] = useState({ loading: true, error: "" });

  const [suggested, setSuggested] = useState([]);
  const [sgState, setSgState] = useState({ loading: true, error: "" });

  // تطبيع شكل بيانات الاقتراحات من أي فورمات متوقع
  const normalizeSuggested = (payload) => {
    const candidates = [
      payload?.friends,
      payload?.users,
      payload?.suggested,
      payload?.suggestions, // ← الشكل اللي عندك
      payload?.data?.friends,
      payload?.data?.users,
      payload?.data?.suggested,
      payload?.data?.suggestions,
      payload?.data,
      payload,
    ];

    const raw = candidates.find(Array.isArray) || [];

    return raw.map((u, idx) => {
      const id =
        u.id || u._id || u.userId || u.uid || `${u.email || "user"}-${idx}`;

      const name =
        u.username || u.name || u.fullName || u.displayName || u.email || "Unknown";

      // دعم mutualCount من الريسبونس بتاعك
      const mutual =
        u.mutual ??
        u.mutualCount ?? // ← مهم
        u.mutualFriends ??
        u.mutualFriendsCount ??
        (Array.isArray(u.mutuals) ? u.mutuals.length : 0) ??
        0;

      // حروف أولية للأفاتار
      const initials = String(name)
        .split(" ")
        .filter(Boolean)
        .map((w) => w[0]?.toUpperCase() || "")
        .join("")
        .slice(0, 2) || "U";

      return { id, name, mutual, avatar: initials };
    });
  };

  useEffect(() => {
    let cancelled = false;

    const fetchAll = async () => {
      setState({ loading: true, error: "" });
      setSgState({ loading: true, error: "" });

      const [profileRes, suggestedRes] = await Promise.allSettled([
        api.get("/api/users/profile"),
        api.get("/api/friends/suggestedFriends"),
      ]);

      // Profile
      if (!cancelled) {
        if (profileRes.status === "fulfilled") {
          const p = profileRes.value?.data;
          setUser(p?.user || p?.data?.user || null);
          setState({ loading: false, error: "" });
        } else {
          const err = profileRes.reason;
          setState({
            loading: false,
            error:
              err?.response?.data?.message ||
              err?.message ||
              "Failed to load profile",
          });
        }
      }

      // Suggested
      if (!cancelled) {
        if (suggestedRes.status === "fulfilled") {
          const payload = suggestedRes.value?.data;
          const list = normalizeSuggested(payload);
          setSuggested(list);
          setSgState({ loading: false, error: "" });
        } else {
          const err = suggestedRes.reason;
          setSgState({
            loading: false,
            error:
              err?.response?.data?.message ||
              err?.message ||
              "Failed to load suggestions",
          });
        }
      }
    };

    fetchAll();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
  <aside className="fixed top-16 right-0 bottom-0 w-68 bg-white border-l border-gray-200 overflow-y-auto ">
      <div className="p-6 space-y-6">
        {/* User mini card */}
        <div className="border border-gray-200 rounded-2xl p-4 flex items-center gap-3 justify-between">
          <div className="w-11 h-11 rounded-full bg-orange-500 grid place-items-center text-white font-semibold ">
            {user?.username
              ? user.username
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()
              : "JD"}
          </div>

          <div className="flex-1 max-w-33">
            {state.loading ? (
              <>
                <p className="font-semibold text-gray-900">{t("loading", "Loading...")}</p>
                <p className="text-sm text-gray-500">{t("please_wait", "Please wait")}</p>
              </>
            ) : state.error ? (
              <>
                <p className="font-semibold text-gray-900">{t("john_doe", "John Doe")}</p>
                <p className="text-sm text-red-500">{state.error}</p>
              </>
            ) : (
              <>
                <p className="font-semibold text-gray-900 line-clamp-1  ">
                  {user?.username || t("john_doe", "John Doe")}
                </p>
                <p className="text-sm text-gray-500 line-clamp-1">
                  {user?.bio || t("feeling_creative", "Feeling creative 😊")}
                </p>
              </>
            )}
          </div>

        </div>

        {/* Suggested friends */}
        <div className="border border-gray-200 rounded-2xl p-5">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {t("welcome", "People You May Know")}
          </h3>

          {sgState.loading ? (
            <p className="text-sm text-gray-500">{t("loading_suggestions", "Loading suggestions...")}</p>
          ) : sgState.error ? (
            <p className="text-sm text-red-500">{sgState.error}</p>
          ) : suggested.length === 0 ? (
            <p className="text-sm text-gray-500">{t("no_suggestions", "No suggestions right now.")}</p>
          ) : (
            <div className="space-y-4">
              {suggested.map((p) => (
                <div key={p.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {/* 👇 التعديل هنا علشان تبان دائرة مظبوطة */}
                    <div className="inline-flex items-center justify-center w-11 h-11 aspect-square rounded-full text-gray-700 font-medium ring-1 ring-gray-300 shadow-inner select-none">
                      {p.avatar}
                    </div>

                    <div>
                      <p className="font-medium text-sm text-gray-900">
                        {p.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {p.mutual || 0} {t("mutual_friends", "mutual friends")}
                      </p>
                    </div>
                  </div>

                  {/* زر Follow */}
                  <button
                    type="button"
                    className="group inline-flex items-center text-sm font-medium text-orange-600 focus:outline-none"
                  >
                    <span
                      className="
                        inline-block rounded-full border border-orange-200
                        px-2 py-0.5
                        transition-all duration-150
                        group-focus-visible:ring-2 group-focus-visible:ring-orange-300
                      "
                    >
                      {t("follow", "Follow")}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
