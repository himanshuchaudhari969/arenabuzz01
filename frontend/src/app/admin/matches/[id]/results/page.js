import { Suspense } from "react";
import ResultsEntry from "@/components/admin/ResultsEntry";

// ResultsEntry reads the match id from the URL, so it needs a Suspense boundary.
export default function ResultsEntryPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-center text-muted">Loading…</p>}>
      <ResultsEntry />
    </Suspense>
  );
}
