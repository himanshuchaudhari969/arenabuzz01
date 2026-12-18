"use client";

import Link from "next/link";
import { clearToken, useAdminToken } from "@/lib/adminSession";

export default function AdminBar() {
  const token = useAdminToken();

  return (
    <header className="bg-ink text-white">
      <div className="mx-auto flex max-w-screen-2xl items-center gap-4 px-4 py-3">
        <Link href="/admin" className="font-bold">
          ArenaBuzz <span className="font-medium text-white/70">Admin</span>
        </Link>
        <Link href="/" className="ml-auto text-sm text-white/80 hover:text-white">
          View site
        </Link>
        {token && (
          <button
            type="button"
            onClick={clearToken}
            className="min-h-11 rounded-lg border border-white/30 px-3 text-sm hover:bg-white/10"
          >
            Log out
          </button>
        )}
      </div>
    </header>
  );
}
