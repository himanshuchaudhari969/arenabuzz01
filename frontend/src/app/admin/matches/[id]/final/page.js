import { Suspense } from "react";
import FinalResultEntry from "@/components/admin/FinalResultEntry";

// FinalResultEntry reads the match id from the URL, so it needs a Suspense boundary.
export default function FinalResultPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-center text-muted">Loading…</p>}>
      <FinalResultEntry />
    </Suspense>
  );
}
