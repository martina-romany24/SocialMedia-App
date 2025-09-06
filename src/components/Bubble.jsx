import React from "react";

/**
 * m: {
 *   id, sender: "me" | "them", text, time, ts,
 *   status?: "sending" | "sent" | "delivered" | "seen"
 * }
 * meAvatarUrl, themAvatarUrl: strings (optional)
 * themName: string (for alt)
 */
export default function Bubble({ m, meAvatarUrl, themAvatarUrl, themName = "User" }) {
  const isMe = m.sender === "me";

  return (
    <div className={"w-full flex items-end gap-2 " + (isMe ? "justify-end" : "justify-start")}>
      {/* avatar (left for them) */}
      {!isMe && (
        themAvatarUrl ? (
          <img src={themAvatarUrl} alt={themName} className="w-7 h-7 rounded-full object-cover" />
        ) : (
          <div className="w-7 h-7 rounded-full bg-[#1F2430]" />
        )
      )}

      {/* bubble */}
      <div
        className={
          "max-w-[85%] sm:max-w-[75%] md:max-w-[65%] lg:max-w-[55%] " +
          "rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm shadow-sm break-words " +
          (isMe ? "bg-orange-500/90 text-white" : "bg-[#1A1D24] text-white")
        }
      >
        {m.text && <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>}

        {/* footer: time + ticks */}
        <div className={"mt-1.5 flex items-center gap-1 " + (isMe ? "justify-end" : "justify-start")}>
          <span className={isMe ? "text-white/80 text-[10px] sm:text-[11px]" : "text-white/50 text-[10px] sm:text-[11px]"}>{m.time}</span>
          {isMe && <Ticks status={m.status} />}
        </div>
      </div>

      {/* avatar (right for me) */}
      {isMe && (
        meAvatarUrl ? (
          <img src={meAvatarUrl} alt="Me" className="w-7 h-7 rounded-full object-cover" />
        ) : (
          <div className="w-7 h-7 rounded-full bg-[#1F2430]" />
        )
      )}
    </div>
  );
}

function Ticks({ status }) {
  // one tick for "sent", two ticks for "delivered", two green ticks for "seen"
  const one = status === "sent";
  const two = status === "delivered" || status === "seen";
  const green = status === "seen";

  const base = "w-3.5 h-3.5";
  const color = green ? "stroke-emerald-400" : "stroke-white/80";

  if (one) {
    return (
      <svg viewBox="0 0 24 24" className={base + " " + color} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 6L9 17l-5-5" />
      </svg>
    );
  }
  if (two) {
    return (
      <div className="flex -space-x-2">
        <svg viewBox="0 0 24 24" className={base + " " + color} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6L9 17l-5-5" />
        </svg>
        <svg viewBox="0 0 24 24" className={base + " " + color} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 8L11 19l-5-5" />
        </svg>
      </div>
    );
  }
  // sending (spinner-ish)
  return (
    <svg viewBox="0 0 24 24" className={base + " animate-pulse stroke-white/60"} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}
