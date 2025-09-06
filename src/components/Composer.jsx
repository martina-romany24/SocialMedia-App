// src/components/Composer.jsx
import React, { useRef, useState, useEffect } from "react";
import { Send } from "lucide-react";

const EMOJIS = [
  "😀",
  "😁",
  "😂",
  "🤣",
  "😊",
  "😍",
  "😘",
  "😎",
  "😇",
  "🤩",
  "🤔",
  "🤗",
  "🙂",
  "😉",
  "🙃",
  "😅",
  "😭",
  "😤",
  "👍",
  "👎",
  "🙏",
  "👏",
  "🔥",
  "✨",
  "💯",
  "✅",
  "❌",
  "🎉",
  "❤️",
  "💙",
  "💚",
  "💛",
  "🧡",
  "💜",
  "🤍",
  "🤎",
];

export default function Composer({ onSend, onTyping }) {
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [showEmoji, setShowEmoji] = useState(false);

  const inputRef = useRef(null);
  const fileRef = useRef(null);
  const emojiBtnRef = useRef(null);
  const popoverRef = useRef(null);
  const typingTimer = useRef(null);

  // close popover when clicking outside
  useEffect(() => {
    const onDocClick = (e) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target) &&
        !emojiBtnRef.current?.contains(e.target)
      ) {
        setShowEmoji(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // revoke file preview URL
  useEffect(() => {
    return () => {
      if (file?.preview) URL.revokeObjectURL(file.preview);
    };
  }, [file]);

  // typing indicator (debounced stop)
  const notifyTyping = () => {
    onTyping?.(true);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => onTyping?.(false), 1500);
  };

  const handlePickFile = () => fileRef.current?.click();
  const handleFileChange = (e) => {
    const f = e.target.files?.[0] || null;
    if (!f) return;
    f.preview = URL.createObjectURL(f);
    setFile(f);
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed && !file) return;
    onSend?.({ text: trimmed || undefined, file });
    setText("");
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";
    onTyping?.(false);
    // keep emoji picker open or closed as-is; user decides
    inputRef.current?.focus();
  };

  // insert emoji WITHOUT closing the picker (so you can pick many quickly)
  const addEmoji = (e) => {
    setText((t) => (t || "") + e);
    // re-focus the input for immediate typing
    inputRef.current?.focus();
    notifyTyping();
  };

  return (
    <div className="sticky bottom-0 left-0 right-0 z-20 p-3 sm:p-4 border-t border-white/5 bg-transparent [padding-bottom:env(safe-area-inset-bottom)]">
      <div className="relative flex items-center gap-2 sm:gap-3 bg-[#12141A] rounded-3xl px-3 sm:px-5 py-2.5 w-full max-w-3xl mx-auto">
        {/* hidden file input */}
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* input */}
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            notifyTyping();
          }}
          placeholder="Type a message..."
          className="flex-1 min-w-0 bg-transparent outline-none text-white/90 placeholder-white/60 py-2 sm:py-2.5"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
            if (e.key === "Escape") setShowEmoji(false);
          }}
        />

        {/* emoji button */}
        <button
          ref={emojiBtnRef}
          type="button"
          className="h-10 w-10 flex items-center justify-center rounded-xl hover:bg-white/5 text-white/80 shrink-0"
          title="Emoji"
          onClick={() => {
            setShowEmoji((s) => !s);
            // focus input so typing continues while picker is open
            setTimeout(() => inputRef.current?.focus(), 0);
          }}
          aria-expanded={showEmoji}
          aria-controls="emoji-pop"
        >
          <span className="text-lg leading-none">😊</span>
        </button>

        {/* send button */}
        <button
          type="button"
          onClick={handleSend}
          title="Send"
          aria-label="Send message"
        >
          <Send className="w-5 h-5" strokeWidth={1.8} />
        </button>

        {/* emoji popover (stays open while selecting) */}
        {showEmoji && (
          <div
            id="emoji-pop"
            ref={popoverRef}
            className="absolute bottom-14 right-2 z-30 w-auto rounded-2xl bg-[#181B22] text-white p-2 shadow-2xl border border-white/10"
          >
            <div className="grid grid-cols-8 gap-1.5">
              {EMOJIS.map((e) => (
                <button
                  key={e}
                  type="button"
                  className="text-xl leading-none p-1 rounded hover:bg-white/10"
                  onClick={() => addEmoji(e)} // <-- does NOT close
                  aria-label={`Insert ${e}`}
                >
                  {e}
                </button>
              ))}
            </div>

            {/* quick actions */}
          </div>
        )}
      </div>
    </div>
  );
}
