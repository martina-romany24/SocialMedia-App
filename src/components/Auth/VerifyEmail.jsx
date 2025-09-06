import React, { useState } from "react";
import { useFormik } from "formik";
import Joi from "joi";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "./AuthLayout";
import TextInput from "./TextInput";
// ✅ إضافة التوست
import toast from "react-hot-toast";

export default function VerifyEmail() {
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();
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
        await axios.post(`${API}/api/auth/verify-email`, {
          email: values.email.trim(),
        });
        setSent(true);
        toast.success("Verification code sent!");
        setTimeout(() => navigate("/otp"), 600);
      } catch (err) {
        const msg = err.response?.data?.message || "Could not send verification email.";
        setErrors({ email: msg });
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <AuthLayout
      title="Verify Email"
      subtitle={sent ? "We sent you a verification code." : "Enter your email to receive a verification code"}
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
          {formik.isSubmitting ? "Sending..." : "Send Code"}
        </button>
        <p className="mt-4 text-center text-sm">
          Already have a code?{" "}
          <Link to="/otp" className="!text-orange-400 hover:!text-orange-300">
            Enter it here
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
