import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, Ticket, User } from "lucide-react";
import Button from "../components/common/Button.jsx";
import useAuth from "../hooks/useAuth.js";
import { extractAuthError } from "../services/authService.js";

function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    if (name.trim().length < 2) {
      setErrorMessage("Name must be at least 2 characters.");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password
      });
      navigate("/", { replace: true });
    } catch (error) {
      setErrorMessage(extractAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="app-container flex min-h-[calc(100vh-14rem)] items-center justify-center py-10">
      <div className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--primary)] text-white">
            <Ticket className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Create Account
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Join StagePass to book concerts, sports, conferences & theatre
          </p>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mb-4 rounded-md border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-3.5 py-2.5 text-xs font-medium text-[var(--primary-hover)]"
          >
            {errorMessage}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-semibold text-[var(--text-primary)]">
            Full Name
            <div className="relative mt-1.5">
              <User
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
              />
              <input
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your full name"
                className="h-10 w-full rounded-[4px] border border-[var(--border)] bg-[var(--surface)] pr-3 pl-9 text-sm font-normal text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/75 focus:border-[var(--primary)] focus:outline-none"
              />
            </div>
          </label>

          <label className="block text-xs font-semibold text-[var(--text-primary)]">
            Email Address
            <div className="relative mt-1.5">
              <Mail
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
              />
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="h-10 w-full rounded-[4px] border border-[var(--border)] bg-[var(--surface)] pr-3 pl-9 text-sm font-normal text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/75 focus:border-[var(--primary)] focus:outline-none"
              />
            </div>
          </label>

          <label className="block text-xs font-semibold text-[var(--text-primary)]">
            Password (minimum 8 characters)
            <div className="relative mt-1.5">
              <Lock
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
              />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Create a password"
                className="h-10 w-full rounded-[4px] border border-[var(--border)] bg-[var(--surface)] pr-10 pl-9 text-sm font-normal text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/75 focus:border-[var(--primary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </label>

          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={submitting}
            className="w-full"
          >
            Create Account
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-[var(--text-secondary)]">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-[var(--primary)] hover:text-[var(--primary-hover)]"
          >
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}

export default RegisterPage;
