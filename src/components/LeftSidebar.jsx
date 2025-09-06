import React, { useMemo } from "react";

export default function LeftSidebar({
  chats,
  activeId,
  onSelect,
  search,
  setSearch,
  className = "",
}) {
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.lastMsgPreview || "").toLowerCase().includes(q)
    );
  }, [chats, search]);

  return (
    <aside
      className={
        "leftbar w-full md:w-[340px] flex flex-col min-h-screen border-r " +
        "border-slate-200 dark:border-slate-700 " +
        "text-slate-900 dark:text-slate-100 " +
        className
      }
    >
      <div className="px-5 py-4">
        <h1 className="text-xl sm:text-2xl font-bold message-text">Messages</h1>
        </div>

      <div className="px-4 pb-3">
        <div className="relative">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations..."
            className="
              search-input
              w-full rounded-xl pl-11 pr-3 py-2.5 outline-none
              focus:ring-2 focus:ring-indigo-500/50 focus:border-transparent
            "
          />
          <svg
            className="search-icon"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15z"
            />
          </svg>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scroll pr-1">
        {filtered.map((c) => (
          <button
            key={c.id}
            onClick={() => onSelect(c.id)}
            className={
              "w-full flex items-start gap-3 px-4 py-3 transition my-3 " +
              "hover:bg-slate-100 dark:hover:bg-white/5 " +
              (c.id === activeId ? " bg-slate-100 dark:bg-white/10" : "")
            }
          >
            <div className="relative shrink-0">
              {c.avatarUrl ? (
                <img
                  src={c.avatarUrl}
                  alt={c.name}
                  className="w-10 h-10 rounded-full object-cover"
                />
              ) : (
                <div
                  className="
                    w-10 h-10 rounded-full grid place-items-center font-semibold
                    bg-slate-200 text-slate-700
                    dark:bg-[#1F2430] dark:text-white/80
                  "
                >
                  {c.avatarText || c.name[0]}
                </div>
              )}
              {c.online && (
                <span className="absolute -bottom-0 -right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#13151A]" />
              )}
            </div>

            <div className="flex-1 text-left min-w-0 ">
              <div className="flex items-center gap-2">
                <p className="chat-name font-medium truncate message-text">{c.name}</p>

                {c.badge && (
                  <span className="chat-badge text-[10px] px-2 py-0.5 rounded-full">
                    {c.badge}
                  </span>
                )}

                <span className="chat-meta ml-auto text-xs whitespace-nowrap">
                  {c.lastActive}
                </span>
              </div>

              {c.typing ? (
                <p className="chat-typing text-sm flex items-center gap-1">
                  <span>Typing</span>
                  <span className="inline-flex">
                    <span className="w-1 h-1 rounded-full bg-current animate-bounce [animation-delay:-.2s]" />
                    <span className="w-1 h-1 rounded-full bg-current animate-bounce mx-1" />
                    <span className="w-1 h-1 rounded-full bg-current animate-bounce [animation-delay:.2s]" />
                  </span>
                </p>
              ) : (
                <p className="chat-preview text-sm truncate message-text">
                  {c.lastMsgPreview}
                </p>
              )}
            </div>

            {c.unread ? (
              <span className="ml-2 grid place-items-center text-[11px] text-white bg-indigo-600 w-6 h-6 rounded-full">
                {c.unread}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </aside>
  );
}
