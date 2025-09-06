import React from "react";

export default function TopBar({ name, onOpenSidebar }) {
  return (
    <div className="h-[56px] sm:h-[64px] sticky top-0 z-10 border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        {/* mobile: open sidebar */}
        <button
          onClick={onOpenSidebar}
          className="md:hidden p-2 -ml-1 rounded-lg hover:bg-white/5 text-white/80"
          aria-label="Open conversations"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
          >
            <path
              strokeWidth="1.8"
              strokeLinecap="round"
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>

        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-orange-500 grid place-items-center text-white/80 font-semibold">
          S
        </div>
        <div>
          <p className="message-text  font-semibold truncate max-w-[55vw] sm:max-w-none  ">
            {name}
          </p>
          <p className="text-[11px] sm:text-xs message-text">Online</p>
        </div>
      </div>
    </div>
  );
}

