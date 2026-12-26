"use client";

import { useState } from "react";
import FormField, { inputClass } from "./manage/FormField";

// Input for the 6-digit code of the phone app. A backup code has letters, so it needs the normal keyboard.
export default function CodeField({ allowBackup = true, autoFocus = false }) {
  const [backup, setBackup] = useState(false);

  return (
    <div className="flex flex-col items-start gap-1">
      <div className="w-full">
        <FormField label={backup ? "Backup code" : "6-digit code from your phone app"}>
          <input
            key={backup ? "backup" : "app"}
            name="code"
            inputMode={backup ? "text" : "numeric"}
            autoComplete="one-time-code"
            maxLength={20}
            autoFocus={autoFocus}
            required
            placeholder={backup ? "ABCDE-FGHJK" : "123 456"}
            className={`${inputClass} text-lg tracking-widest`}
          />
        </FormField>
      </div>
      {allowBackup && (
        <button type="button" onClick={() => setBackup(!backup)} className="min-h-11 text-sm font-semibold text-brand">
          {backup ? "Use the phone app" : "Phone not with you? Use a backup code"}
        </button>
      )}
    </div>
  );
}
