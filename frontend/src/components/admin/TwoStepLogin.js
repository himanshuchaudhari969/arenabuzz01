"use client";

import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import CodeField from "./CodeField";
import QrCode from "./QrCode";
import FormField, { FormError, dangerButton, inputClass, primaryButton, secondaryButton } from "./manage/FormField";

const FEW_BACKUP_CODES = 3;

// Turns two-step login on (password → QR code → first code → backup codes) or off.
export default function TwoStepLogin() {
  const { token, request } = useAdminApi();
  const [status, setStatus] = useState(null); // { enabled, backupCodesLeft }
  const [setup, setSetup] = useState(null); // { secret, link } while the phone is being added
  const [backupCodes, setBackupCodes] = useState(null); // shown once, right after turning on
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    request("/admin/two-step").then(
      (loaded) => !cancelled && setStatus(loaded),
      (loadError) => !cancelled && setError(loadError.message),
    );
    return () => {
      cancelled = true;
    };
  }, [token, request]);

  // Sends a form's fields to /admin/two-step/<step>.
  const send = (step, onDone) => async (event) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError(null);
    try {
      onDone(await request(`/admin/two-step/${step}`, { method: "POST", body }));
    } catch (sendError) {
      setError(sendError.message);
    } finally {
      setBusy(false);
    }
  };

  const onConfirmed = (answer) => {
    setSetup(null);
    setBackupCodes(answer.backupCodes);
    setStatus({ enabled: true, backupCodesLeft: answer.backupCodes.length });
  };

  async function copyCodes() {
    try {
      await navigator.clipboard.writeText(backupCodes.join("\n"));
      setCopied(true);
    } catch {
      setError("Could not copy. Write the codes down instead.");
    }
  }

  const password = (
    <FormField label="Your admin password">
      <input name="password" type="password" autoComplete="current-password" required className={inputClass} />
    </FormField>
  );

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5 px-4 py-6">
      <h1 className="text-2xl font-bold">Security</h1>

      <section className="flex flex-col gap-4 rounded-card border border-line bg-white p-5">
        <div className="flex items-center gap-3">
          <h2 className="font-bold">Two-step login</h2>
          {status && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                status.enabled ? "bg-brand-soft text-brand-dark" : "bg-live-pale text-live-dark"
              }`}
            >
              {status.enabled ? "On" : "Off"}
            </span>
          )}
        </div>

        {!status && !error && <p className="text-sm text-muted">Loading…</p>}

        {status && !status.enabled && !setup && (
          <form onSubmit={send("setup", setSetup)} className="flex flex-col gap-4">
            <p className="text-sm text-ink-soft">
              After your password, the login also asks for a 6-digit code from the Google Authenticator app on your phone.
              A stolen password alone cannot open the admin panel.
            </p>
            {password}
            <button type="submit" disabled={busy} className={primaryButton}>
              Set up
            </button>
          </form>
        )}

        {setup && (
          <form onSubmit={send("confirm", onConfirmed)} className="flex flex-col gap-4">
            <p className="text-sm text-ink-soft">
              1. In Google Authenticator tap <b>+</b>, then <b>Scan a QR code</b>. Do not share this picture with anyone.
            </p>
            <div className="self-center">
              <QrCode text={setup.link} label="QR code for the authenticator app" />
            </div>
            <p className="text-sm text-muted">
              Cannot scan? <a href={setup.link} className="font-semibold text-brand">Open it on this phone</a>, or type this
              key in the app: <span className="font-mono break-all text-ink">{setup.secret.match(/.{1,4}/g).join(" ")}</span>
            </p>
            <p className="text-sm text-ink-soft">2. Type the code the app shows now.</p>
            <CodeField allowBackup={false} />
            <button type="submit" disabled={busy} className={primaryButton}>
              Turn on
            </button>
          </form>
        )}

        {backupCodes && (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-ink-soft">
              <b>Save these backup codes now.</b> They are not shown again. If you lose your phone, each one logs you in once.
              Keep them away from your phone, for example on paper.
            </p>
            <ul className="grid grid-cols-2 gap-2 rounded-lg bg-page p-4 text-center font-mono">
              {backupCodes.map((code) => (
                <li key={code}>{code}</li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={copyCodes} className={secondaryButton}>
                {copied ? "Copied" : "Copy"}
              </button>
              <button type="button" onClick={() => setBackupCodes(null)} className={primaryButton}>
                I have saved them
              </button>
            </div>
          </div>
        )}

        {status?.enabled && !backupCodes && (
          <>
            <p className="text-sm text-ink-soft">
              The login asks for your password and a code from your phone.{" "}
              <span className={status.backupCodesLeft < FEW_BACKUP_CODES ? "font-semibold text-live" : ""}>
                Backup codes left: {status.backupCodesLeft}.
              </span>
            </p>
            <details>
              <summary className="cursor-pointer text-sm font-semibold">New phone or new backup codes?</summary>
              <form onSubmit={send("disable", setStatus)} className="mt-4 flex flex-col gap-4">
                <p className="text-sm text-muted">Turn two-step login off here, then set it up again.</p>
                {password}
                <CodeField />
                <button type="submit" disabled={busy} className={dangerButton}>
                  Turn off
                </button>
              </form>
            </details>
          </>
        )}

        <FormError message={error} />
      </section>
    </div>
  );
}
