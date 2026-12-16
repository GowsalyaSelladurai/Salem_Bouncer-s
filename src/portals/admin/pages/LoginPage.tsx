"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthApiError, loginAdmin } from "@/lib/api/auth-client";
import { resolveSafeAdminNext } from "@/lib/auth-redirect";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const destination = resolveSafeAdminNext(searchParams.get("next"));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const trimmedEmail = email.trim();
    const nextFieldErrors: Record<string, string> = {};
    if (!trimmedEmail) {
      nextFieldErrors.email = "Enter your email address.";
    }
    if (!password) {
      nextFieldErrors.password = "Enter your password.";
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError("Please correct the highlighted fields and try again.");
      return;
    }

    setBusy(true);
    setError("");
    setFieldErrors({});

    try {
      await loginAdmin({ email: trimmedEmail, password });
      router.replace(destination);
      router.refresh();
    } catch (caught) {
      if (caught instanceof AuthApiError) {
        setFieldErrors(caught.fieldErrors);
        setError(caught.message);
      } else {
        setError("Sign-in failed. Please try again.");
      }
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-ink-soft px-4">
      <form onSubmit={handleSubmit} noValidate className="card w-full max-w-sm">
        <h1 className="text-2xl">
          Admin <span className="text-brand-dark">Login</span>
        </h1>

        <label className="label" htmlFor="admin-email">
          Email
        </label>
        <input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          required
          disabled={busy}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(fieldErrors.email)}
          className="input"
        />
        {fieldErrors.email && (
          <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.email}</p>
        )}

        <label className="label" htmlFor="admin-password">
          Password
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={busy}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={Boolean(fieldErrors.password)}
          className="input"
        />
        {fieldErrors.password && (
          <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.password}</p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="btn mt-5 block w-full disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>

        {error ? (
          <p role="alert" className="mt-3 text-sm font-semibold text-red-700">
            {error}
          </p>
        ) : (
          <p className="mt-3 text-xs text-stone-500">
            Authorized Salem Bouncers administrators only.
          </p>
        )}
      </form>
    </main>
  );
}
