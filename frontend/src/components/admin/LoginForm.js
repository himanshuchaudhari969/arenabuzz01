"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { saveToken, useAdminToken } from "@/lib/adminSession";

export default function LoginForm() {
  const router = useRouter();
  const token = useAdminToken();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (token) router.replace("/admin");
  }, [token, router]);

  async function onSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const { token: newToken } = await apiRequest("/admin/login", {
        method: "POST",
        body: { username: form.get("username"), password: form.get("password") },
      });
      saveToken(newToken);
    } catch (loginError) {
      setError(loginError.message);
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mx-auto mt-16 w-full max-w-sm rounded-card border border-line bg-white p-6"
    >
      <h1 className="text-xl font-bold">Admin login</h1>
      <p className="mt-1 text-sm text-muted">Only for the person running live matches.</p>

      <label htmlFor="username" className="mt-5 block text-sm font-semibold">
        Username
      </label>
      <input
        id="username"
        name="username"
        autoComplete="username"
        required
        className="mt-1 h-11 w-full rounded-lg border border-line px-3"
      />

      <label htmlFor="password" className="mt-4 block text-sm font-semibold">
        Password
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        className="mt-1 h-11 w-full rounded-lg border border-line px-3"
      />

      {error && (
        <p role="alert" className="mt-4 text-sm font-medium text-live">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="mt-5 h-11 w-full rounded-lg bg-brand font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
      >
        {busy ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
