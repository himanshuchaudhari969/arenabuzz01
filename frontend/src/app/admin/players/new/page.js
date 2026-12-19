import { Suspense } from "react";
import PlayerForm from "@/components/admin/manage/PlayerForm";

// PlayerForm reads ?game= and ?team= from the URL, so it needs a Suspense boundary.
export default function NewPlayerPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-center text-muted">Loading…</p>}>
      <PlayerForm />
    </Suspense>
  );
}
