// src/components/Auth/Signup.jsx
import React, { useState } from "react";
import { useFormik } from "formik";
import Joi from "joi";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import AuthLayout from "./AuthLayout";
import TextInput from "./TextInput";
// ✅ إضافة التوست
import toast from "react-hot-toast";

const Eye = ({ onClick }) => (
  <button type="button" onClick={onClick} aria-label="Show password">
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7" />
    </svg>
  </button>
);

const EyeOff = ({ onClick }) => (
  <button type="button" onClick={onClick} aria-label="Hide password">
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18M9.88 9.88A3 3 0 0012 15a3 3 0 002.12-.88" />
    </svg>
  </button>
);

export default function Signup() {
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const navigate = useNavigate();
  const { login } = useAuth();
  const API = import.meta.env.VITE_API_BASE_URL;

  const schema = Joi.object({
    username: Joi.string().trim().min(2).required().label("Username"),
    email: Joi.string().trim().email({ tlds: { allow: false } }).required().label("Email"),
    password: Joi.string().min(6).required().label("Password"),
    confirmPassword: Joi.any()
      .valid(Joi.ref("password"))
      .required()
      .label("Confirm password")
      .messages({ "any.only": "Passwords do not match" }),
  });

  const validate = (values) => {
    const v = {
      username: values.username?.trim() || "",
      email: values.email?.trim() || "",
      password: values.password || "",
      confirmPassword: values.confirmPassword || "",
    };
    const { error } = schema.validate(v, { abortEarly: false });
    if (!error) return {};
    const errors = {};
    error.details.forEach((d) => {
      const key = d.path?.[0] || "email";
      errors[key] = d.message;
    });
    return errors;
  };

  const formik = useFormik({
    initialValues: { username: "", email: "", password: "", confirmPassword: "" },
    validate,
    validateOnBlur: true,
    validateOnChange: false,
    onSubmit: async (values, { setErrors }) => {
      setSubmitting(true);
      try {
        const payload = {
          username: values.username.trim(),
          email: values.email.trim(),
          password: values.password,
          confirmPassword: values.confirmPassword,
        };

        const res = await axios.post(`${API}/api/auth/signup`, payload);

        const token =
          res?.data?.token ||
          res?.data?.accessToken ||
          res?.data?.data?.token ||
          null;

        if (token) {
          login(token, res?.data?.user || null);
          toast.success("Account created successfully");
          navigate("/home", { replace: true });
        } else {
          toast.success("Please verify your email");
          navigate("/verify-email", { replace: true });
        }
      } catch (err) {
        const resp = err.response?.data;
        let fieldErrors = {};
        if (resp?.errors && Array.isArray(resp.errors)) {
          resp.errors.forEach((e) => {
            const key = e.path || e.field || e.param || "email";
            fieldErrors[key] = e.msg || e.message || "Invalid value";
          });
        } else if (resp?.errors && typeof resp.errors === "object") {
          fieldErrors = resp.errors;
        } else if (resp?.message) {
          fieldErrors.email = resp.message;
        } else {
          fieldErrors.email = "Sign up failed. Please try again.";
        }
        setErrors(fieldErrors);

        const toastMsg =
          resp?.message ||
          fieldErrors.email ||
          "Sign up failed. Please try again.";
        toast.error(toastMsg);
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <AuthLayout
      title="Create Account"
      subtitle="Join SocialUs today"
      backTo={{ href: "/login", label: "Already have an account? Sign in" }}
    >
      <form
        onSubmit={formik.handleSubmit}
        className="w-full max-w-md sm:max-w-lg mx-auto grid grid-cols-1 gap-3 sm:gap-4"
      >
        <TextInput
          label="Username"
          name="username"
          placeholder="your_username"
          value={formik.values.username}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.username && formik.errors.username}
        />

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

        <TextInput
          label="Confirm Password"
          name="confirmPassword"
          type={showConfirm ? "text" : "password"}
          value={formik.values.confirmPassword}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.confirmPassword && formik.errors.confirmPassword}
          rightAdornment={
            showConfirm ? (
              <EyeOff onClick={() => setShowConfirm(false)} />
            ) : (
              <Eye onClick={() => setShowConfirm(true)} />
            )
          }
        />

        <button
          type="submit"
          disabled={submitting}
          className="mt-1 sm:mt-2 w-full rounded-xl bg-orange-600 hover:bg-orange-700 transition-colors py-3 font-medium disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {submitting ? "Creating Account..." : "Create Account"}
        </button>
      </form>
    </AuthLayout>
  );
}
