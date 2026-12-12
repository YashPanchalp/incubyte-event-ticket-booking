import { useState } from "react";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import Button from "../common/Button.jsx";
import useAuth from "../../hooks/useAuth.js";
import { extractAuthError } from "../../services/authService.js";

function EmailLoginForm({ onSuccess }) {
  const { login, register } = useAuth();

  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const isRegister = mode === "register";

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    if (isRegister && name.trim().length < 2) {
      setErrorMessage("Please enter your full name (at least 2 characters).");
      return;
    }

    if (!email.trim()) {
      setErrorMessage("Please enter your email address.");
      return;
    }

    if (isRegister ? password.length < 8 : !password) {
      setErrorMessage(
        isRegister
          ? "Password must be at least 8 characters."
          : "Please enter your password."
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = isRegister
        ? await register({
            name: name.trim(),
            email: email.trim(),
            password
          })
        : await login({
            email: email.trim(),
            password
          });

      onSuccess?.(result);
    } catch (error) {
      setErrorMessage(extractAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <p className="mb-4 text-center text-xs text-[var(--text-secondary)]">
        {isRegister
          ? "Create an account with your email and password"
          : "Sign in with your registered email and password"}
      </p>

      {errorMessage ? (
        <div
          role="alert"
          className="mb-4 rounded-[4px] border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-3 py-2 text-xs font-medium text-[var(--primary-hover)]"
        >
          {errorMessage}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {isRegister ? (
          <label className="block text-xs font-medium text-[var(--text-primary)]">
            Full Name
            <div className="relative mt-1">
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
                className="h-10 w-full rounded-[4px] border border-[var(--border)] bg-[var(--surface)] pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/75 focus:border-[var(--primary)] focus:outline-none"
              />
            </div>
          </label>
        ) : null}

        <label className="block text-xs font-medium text-[var(--text-primary)]">
          Email Address
          <div className="relative mt-1">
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
              className="h-10 w-full rounded-[4px] border border-[var(--border)] bg-[var(--surface)] pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/75 focus:border-[var(--primary)] focus:outline-none"
            />
          </div>
        </label>

        <label className="block text-xs font-medium text-[var(--text-primary)]">
          {isRegister ? "Password (min 8 characters)" : "Password"}
          <div className="relative mt-1">
            <Lock
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
            />
            <input
              type={showPassword ? "text" : "password"}
              autoComplete={isRegister ? "new-password" : "current-password"}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter password"
              className="h-10 w-full rounded-[4px] border border-[var(--border)] bg-[var(--surface)] pr-10 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/75 focus:border-[var(--primary)] focus:outline-none"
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
          className="mt-1 w-full"
        >
          {isRegister ? "Create Account" : "Continue"}
        </Button>
      </form>

      {!isRegister ? (
        <div className="mt-4 rounded-[4px] border border-[var(--border)] bg-[var(--background)] p-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Test Credentials
          </p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail("demo.user@stagepass.dev");
                setPassword("Password123!");
                setErrorMessage("");
              }}
              className="rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
            >
              Fill Demo User
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("admin@stagepass.dev");
                setPassword("Admin123!");
                setErrorMessage("");
              }}
              className="rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
            >
              Fill Admin
            </button>
          </div>
        </div>
      ) : null}

      <p className="mt-4 text-center text-xs text-[var(--text-secondary)]">
        {isRegister ? "Already have an account?" : "New here?"}{" "}
        <button
          type="button"
          onClick={() => {
            setMode(isRegister ? "login" : "register");
            setErrorMessage("");
          }}
          className="font-semibold text-[var(--primary)] hover:text-[var(--primary-hover)]"
        >
          {isRegister ? "Sign in" : "Create an account"}
        </button>
      </p>
    </div>
  );
}

export default EmailLoginForm;
