// src/components/Auth/Login.jsx
import React, { useState } from "react";
import { useFormik } from "formik";
import Joi from "joi";
import axios from "axios";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import AuthLayout from "./AuthLayout";
import TextInput from "./TextInput";
// ✅ إضافة التوست
import toast from "react-hot-toast";

const Eye = ({ onClick }) => (
  <button type="button" onClick={onClick} aria-label="Toggle password">
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-5 w-5 text-zinc-400"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7" />
    </svg>
  </button>
);

const EyeOff = ({ onClick }) => (
  <button type="button" onClick={onClick} aria-label="Toggle password">
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-5 w-5 text-zinc-400"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18M9.88 9.88A3 3 0 0012 15a3 3 0 002.12-.88" />
    </svg>
  </button>
);

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const API = import.meta.env.VITE_API_BASE_URL;

  const schema = Joi.object({
    email: Joi.string().trim().email({ tlds: { allow: false } }).required().label("Email"),
    password: Joi.string().min(6).required().label("Password"),
  });

  const validate = (values) => {
    const v = {
      email: values.email?.trim() || "",
      password: values.password || "",
    };
    const { error } = schema.validate(v, { abortEarly: false });
    if (!error) return {};
    const errors = {};
    error.details.forEach((d) => (errors[d.path[0]] = d.message));
    return errors;
  };

  const formik = useFormik({
    initialValues: { email: "", password: "" },
    validate,
    validateOnBlur: true,
    validateOnChange: false,
    onSubmit: async (values, { setSubmitting, setErrors }) => {
      try {
        const payload = {
          email: values.email.trim(),
          password: values.password,
        };

        const res = await axios.post(`${API}/api/auth/login`, payload);

        const token =
          res?.data?.token ||
          res?.data?.accessToken ||
          res?.data?.data?.token ||
          "session";

        login(token, res?.data?.user || null);

        toast.success("Signed in successfully");

        const redirectTo = location.state?.from?.pathname || "/home";
        navigate(redirectTo, { replace: true });
      } catch (err) {
        const msg = err.response?.data?.message || "Login failed. Please check your credentials.";
        setErrors({ email: msg });
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <AuthLayout
      title="Sign In"
      subtitle="Welcome back to SocialUs"
      backTo={{ href: "/signup", label: "Don't have an account? Sign up" }}
    >
      <form onSubmit={formik.handleSubmit} className="w-full max-w-md sm:max-w-lg mx-auto">
        <TextInput
          label="Email"
          name="email"
          type="email"
          placeholder="you@example.com"
          value={formik.values.email}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.email && formik.errors.email}
        />

        <TextInput
          label="Password"
          name="password"
          type={showPassword ? "text" : "password"}
          placeholder="Your password"
          value={formik.values.password}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.password && formik.errors.password}
          rightAdornment={
            showPassword ? (
              <EyeOff onClick={() => setShowPassword(false)} />
            ) : (
              <Eye onClick={() => setShowPassword(true)} />
            )
          }
        />

        <div className="flex items-center justify-between text-sm">
          <div />
          <Link to="/forgot-password" className="!text-orange-400 hover:!text-orange-300 font-medium">
            Forgot Password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={formik.isSubmitting}
          className="mt-6 w-full rounded-xl bg-orange-600 hover:bg-orange-700 transition-colors py-3 font-medium disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {formik.isSubmitting ? "Signing In..." : "Sign In"}
        </button>
      </form>
    </AuthLayout>
  );
}
