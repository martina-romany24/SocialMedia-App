import React, { useState } from "react";
import { useFormik } from "formik";
import Joi from "joi";
import axios from "axios";
import { Link } from "react-router-dom";
import AuthLayout from "./AuthLayout";
import TextInput from "./TextInput";
// ✅ إضافة التوست
import toast from "react-hot-toast";

export default function ForgotPassword() {
  const [sent, setSent] = useState(false);
  const API = import.meta.env.VITE_API_BASE_URL;

  const schema = Joi.object({
    email: Joi.string().trim().email({ tlds: { allow: false } }).required().label("Email"),
  });

  const validate = (values) => {
    const v = { email: values.email?.trim() || "" };
    const { error } = schema.validate(v, { abortEarly: false });
    if (!error) return {};
    const errors = {};
    error.details.forEach((d) => (errors[d.path[0]] = d.message));
    return errors;
  };

  const formik = useFormik({
    initialValues: { email: "" },
    validate,
    validateOnBlur: true,
    validateOnChange: false,
    onSubmit: async (values, { setSubmitting, setErrors }) => {
      try {
        await axios.post(`${API}/api/auth/forgot-password`, {
          email: values.email.trim(),
        });
        setSent(true);
        toast.success("Reset link sent to your email");
      } catch (err) {
        const msg = err.response?.data?.message || "Failed to send reset link.";
        setErrors({ email: msg });
      
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle={sent ? "Check your inbox for a reset link." : "Enter your email to reset your password"}
      backTo={{ href: "/login", label: "Back to login" }}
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

        <button
          type="submit"
          disabled={formik.isSubmitting}
          className="w-full rounded-xl bg-orange-600 hover:bg-orange-700 transition-colors py-3 font-medium disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {formik.isSubmitting ? "Sending..." : "Send Reset Link"}
        </button>

        <p className="mt-4 text-center text-sm">
          Remembered your password?{" "}
          <Link to="/login" className="!text-orange-400 hover:!text-orange-300">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
