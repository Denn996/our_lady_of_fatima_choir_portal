import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../api/client";
import { VOICE_PART_OPTIONS } from "../utils/format";
import { ChoirLogo } from "../components/ChoirLogo";

const INITIAL = {
  full_name: "",
  username: "",
  email: "",
  voice_part: "soprano",
  registration_number: "",
  phone_number: "",
  year_of_study: "",
  faculty_or_course: "",
  password: "",
  password_confirm: "",
};

export function RegisterPage() {
  const [form, setForm] = useState(INITIAL);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const { register } = useAuth();

  const update = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await register(form);
      setSuccessMessage(
        data.message ||
          "Registration submitted! Please await choir admin approval before signing in."
      );
      setForm(INITIAL);
    } catch (err) {
      setError(extractErrorMessage(err, "Registration failed. Please check the form."));
    } finally {
      setSubmitting(false);
    }
  };

  if (successMessage) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-14">
        <div className="choir-card max-w-lg w-full p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="font-display text-4xl font-bold text-[#0f2544] mb-2">
            Registration Received
          </h1>
          <p className="text-sm text-[#1e242b]/75 leading-relaxed mb-6">
            {successMessage}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/login" className="btn-primary">
              Go to Login
            </Link>
            <Link to="/" className="btn-outline">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-14">
      <div className="choir-card p-7 sm:p-9">
        <div className="text-center mb-8">
          <ChoirLogo className="w-14 h-14 mx-auto mb-4" />
          <h1 className="font-display text-4xl font-bold text-[#0f2544]">
            Choir Member Registration
          </h1>
          <p className="text-sm text-[#1e242b]/65 mt-1.5 max-w-md mx-auto">
            Join the Our Lady of Fatima TTU Choir register. Once approved by the
            admin, you can download notes, songs, photos, and videos.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label-text">Full Name *</label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={update("full_name")}
              placeholder="e.g., Catherine Mutiso"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Username *</label>
            <input
              type="text"
              required
              value={form.username}
              onChange={update("username")}
              placeholder="catherine_m"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Email Address *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={update("email")}
              placeholder="name@students.ttu.ac.ke"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Voice Part *</label>
            <select
              value={form.voice_part}
              onChange={update("voice_part")}
              className="input-field"
            >
              {VOICE_PART_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">TTU Registration Number</label>
            <input
              type="text"
              value={form.registration_number}
              onChange={update("registration_number")}
              placeholder="e.g., SC211/0123/2025"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Phone Number</label>
            <input
              type="text"
              value={form.phone_number}
              onChange={update("phone_number")}
              placeholder="+254 7XX XXX XXX"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Year of Study</label>
            <input
              type="text"
              value={form.year_of_study}
              onChange={update("year_of_study")}
              placeholder="e.g., Year 2"
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Faculty / Course</label>
            <input
              type="text"
              value={form.faculty_or_course}
              onChange={update("faculty_or_course")}
              placeholder="e.g., BSc. Mathematics & Computer Science"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Password *</label>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={update("password")}
              placeholder="Minimum 8 characters"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Confirm Password *</label>
            <input
              type="password"
              required
              minLength={8}
              value={form.password_confirm}
              onChange={update("password_confirm")}
              placeholder="Repeat password"
              className="input-field"
            />
          </div>

          <div className="sm:col-span-2 pt-2">
            <button type="submit" disabled={submitting} className="btn-gold w-full !py-3">
              <UserPlus className="w-4 h-4" />
              {submitting ? "Submitting registration…" : "Submit Registration"}
            </button>
          </div>
        </form>

        <p className="text-center text-sm text-[#1e242b]/70 mt-6">
          Already registered and approved?{" "}
          <Link to="/login" className="font-semibold text-[#0f2544] hover:text-[#a87e28]">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
