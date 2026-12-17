import { Suspense } from "react";
import { connection } from "next/server";
import { apiGet } from "@/lib/api";

// Temporary setup page. The real Home page replaces it in step 5.
export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <section className="w-full max-w-md rounded-card border border-line bg-white p-6">
        <h1 className="text-2xl font-bold text-brand">ArenaBuzz</h1>
        <p className="mt-1 text-muted">
          Live scores, points tables and player stats for BGMI and Free Fire.
        </p>
        <p className="mt-4 text-sm font-medium">
          <Suspense fallback="Checking backend...">
            <BackendStatus />
          </Suspense>
        </p>
      </section>
    </main>
  );
}

async function BackendStatus() {
  await connection(); // check on every visit, not at build time

  const isUp = await apiGet("/health").then(
    () => true,
    () => false,
  );

  return isUp ? (
    <span className="text-brand">Backend connected</span>
  ) : (
    <span className="text-live">Backend not reachable</span>
  );
}
