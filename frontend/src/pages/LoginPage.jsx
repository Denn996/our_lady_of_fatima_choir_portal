import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn, Music2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { extractErrorMessage } from "../api/client";
import { ChoirLogo } from "../components/ChoirLogo";

export function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || "/portal";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(identifier, password);
      showToast(`Welcome back, ${user.full_name || user.username}!`);
      if (user.is_choir_admin && redirectTo === "/portal") {
        navigate("/admin", { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Login failed. Please check your credentials."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-14">
      <div className="choir-card max-w-md w-full p-7 sm:p-9">
        <div className="text-center mb-7">
          <ChoirLogo className="w-14 h-14 mx-auto mb-4" />
          <h1 className="font-display text-4xl font-bold text-[#0f2544]">
            Member Sign In
          </h1>
          <p className="text-sm text-[#1e242b]/65 mt-1.5">
            Access music notes, recordings, choir photos, and music videos.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text" htmlFor="identifier">
              Email or Username
            </label>
            <input
              id="identifier"
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g., mary_w or name@students.ttu.ac.ke"
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="input-field"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full !py-3">
            <LogIn className="w-4 h-4" />
            {submitting ? "Signing in…" : "Sign In to Portal"}
          </button>
        </form>

        <div className="mt-6 rounded-xl bg-[#faf8f4] border border-[#e7e0d2] p-3.5 text-xs text-[#0f2544]/80">
          <div className="font-semibold flex items-center gap-1.5 mb-1">
            <Music2 className="w-3.5 h-3.5 text-[#c89b3c]" /> Demo Accounts (Local Dev)
          </div>
          <div>Admin: <code>admin</code> / <code>ChangeMe123!</code></div>
          <div>Trainer: <code>choirmaster</code> / <code>Trainer123!</code></div>
          <div>Member: <code>mary_w</code> / <code>Member123!</code></div>
        </div>

        <p className="text-center text-sm text-[#1e242b]/70 mt-6">
          New to Our Lady of Fatima Choir?{" "}
          <Link to="/register" className="font-semibold text-[#0f2544] hover:text-[#a87e28]">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}
