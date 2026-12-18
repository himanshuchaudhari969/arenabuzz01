import { Suspense } from "react";
import LiveControl from "@/components/admin/LiveControl";

// LiveControl reads the match id from the URL, so it needs a Suspense boundary.
export default function LiveControlPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-center text-muted">Loading…</p>}>
      <LiveControl />
    </Suspense>
  );
}
