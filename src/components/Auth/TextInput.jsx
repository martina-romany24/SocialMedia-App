import React from "react";

export default function TextInput({
  label,
  name,
  type = "text",
  value,
  onChange,
  onBlur,
  placeholder,
  error,
  rightAdornment,
}) {
  const hasAdornment = !!rightAdornment;

  return (
    <div className="mb-4">
      {label && (
        <label htmlFor={name} className="block mb-1 text-sm text-zinc-300">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={name}
          name={name}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          className={`w-full min-w-0 rounded-xl bg-zinc-900 border ${
            error ? "border-rose-500" : "border-zinc-800"
          } px-4 py-3 ${hasAdornment ? "pr-12" : ""} outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500`}
        />
        {hasAdornment && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2">
            {rightAdornment}
          </span>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-rose-400">{error}</p>}
    </div>
  );
}
