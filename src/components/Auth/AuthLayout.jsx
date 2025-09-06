// src/components/Auth/AuthLayout.jsx
import React from "react";
import { Link } from "react-router-dom";

export default function AuthLayout({ title, subtitle, children, backTo }) {
  return (
    <div
      className="
        min-h-[100svh] w-screen
        overflow-x-hidden
        overflow-y-auto lg:overflow-y-hidden
        bg-zinc-950 text-white
        flex items-center justify-center
        p-3 sm:p-5
      "
    >
      <div className="w-full max-w-md sm:max-w-lg">
        <div className="rounded-2xl shadow-xl border border-zinc-800 bg-zinc-900/80 backdrop-blur overflow-hidden">
          <div className="px-5 py-7 sm:px-8 sm:py-9">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-orange-600 grid place-items-center text-3xl font-bold">
                S
              </div>
              <h1 className="mt-5 text-3xl sm:text-4xl font-extrabold">
                {title}
              </h1>
              {subtitle && <p className="mt-2 text-zinc-300">{subtitle}</p>}

              {backTo && (
                <p className="mt-3">
                  <Link
                    to={backTo.href}
                    className="!text-orange-400 hover:!text-orange-300 text-sm transition-colors"
                  >
                    ← {backTo.label}
                  </Link>
                </p>
              )}
            </div>

            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
