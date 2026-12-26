"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { saveToken, useAdminToken } from "@/lib/adminSession";
import CodeField from "./CodeField";

export default function LoginForm() {
  const router = useRouter();
  const token = useAdminToken();
  const [passed, setPassed] = useState(null); // username and password, once only the code is missing
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (token) router.replace("/admin");
  }, [token, router]);

  async function onSubmit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError(null);
    try {
      const answer = await apiRequest("/admin/login", { method: "POST", body: { ...passed, ...fields } });
      if (answer.needsCode) {
        setPassed(fields);
        setBusy(false);
      } else {
        saveToken(answer.token);
      }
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

      {passed ? (
        <div className="mt-5">
          <CodeField autoFocus />
        </div>
      ) : (
        <>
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
        </>
      )}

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
