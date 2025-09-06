import React, { useRef, useState } from "react";
import { useFormik } from "formik";
import Joi from "joi";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import AuthLayout from "./AuthLayout";
// ✅ إضافة التوست
import toast from "react-hot-toast";

export default function OTP() {
  const inputsRef = useRef([]);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();
  const API = import.meta.env.VITE_API_BASE_URL;

  const schema = Joi.object({
    code: Joi.string().length(6).pattern(/^\d+$/).required().label("Code"),
  });

  const formik = useFormik({
    initialValues: { code: "" },
    validate: (values) => {
      const { error } = schema.validate(values, { abortEarly: false });
      if (!error) return {};
      const errs = {};
      error.details.forEach((d) => (errs[d.path[0]] = d.message));
      return errs;
    },
    onSubmit: async (values, { setErrors }) => {
      setSubmitting(true);
      try {
        const res = await axios.post(`${API}/api/auth/verify-otp`, {
          code: values.code,
        });

        const token =
          res?.data?.token ||
          res?.data?.accessToken ||
          res?.data?.data?.token ||
          "session";

        login(token);
        toast.success("OTP verified");
        navigate("/home", { replace: true });
      } catch (err) {
        const msg = err.response?.data?.message || "Invalid code.";
        setErrors({ code: msg });
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    },
  });

  const handleChange = (i, val) => {
    const next = val.replace(/\D/g, "").slice(0, 1);
    const arr = formik.values.code.split("");
    arr[i] = next;
    formik.setFieldValue("code", arr.join("").padEnd(6, ""));
    if (next && i < 5) inputsRef.current[i + 1]?.focus();
  };

  return (
    <AuthLayout
      title="Enter Verification Code"
      subtitle="Please enter the 6-digit code we sent to your email"
      backTo={{ href: "/login", label: "Back to login" }}
    >
      <form onSubmit={formik.handleSubmit} className="w-full max-w-md sm:max-w-lg mx-auto">
        <div className="grid grid-cols-6 gap-2 sm:gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <input
              key={i}
              ref={(el) => (inputsRef.current[i] = el)}
              inputMode="numeric"
              maxLength={1}
              value={(formik.values.code[i] || "").trim()}
              onChange={(e) => handleChange(i, e.target.value)}
              className="h-11 sm:h-12 rounded-xl bg-zinc-900 border border-zinc-800 text-center text-lg sm:text-xl focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none"
            />
          ))}
        </div>
        {formik.errors.code && (
          <p className="mt-3 text-sm text-rose-400">{formik.errors.code}</p>
        )}
        <button
          type="submit"
          disabled={submitting || formik.values.code.trim().length !== 6}
          className="mt-6 w-full rounded-xl bg-orange-600 hover:bg-orange-700 transition-colors py-3 font-medium disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {submitting ? "Verifying..." : "Verify"}
        </button>
      </form>
    </AuthLayout>
  );
}
