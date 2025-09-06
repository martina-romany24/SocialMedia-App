import React, { useEffect, useRef } from "react";
import Bubble from "./Bubble";

export default function Thread({ messages }) {
  const ref = useRef(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.scrollTo({
        top: ref.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages]);

  return (
    <div
      ref={ref}
      className="flex-1 overflow-y-auto custom-scroll px-3 sm:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4 pb-28"
    >
      {messages.map((m) => (
        <Bubble key={m.id} m={m} />
      ))}
    </div>
  );
}
