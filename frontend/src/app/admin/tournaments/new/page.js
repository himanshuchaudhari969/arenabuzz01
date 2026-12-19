import { Suspense } from "react";
import TournamentForm from "@/components/admin/manage/TournamentForm";

// TournamentForm reads ?game= from the URL, so it needs a Suspense boundary.
export default function NewTournamentPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-center text-muted">Loading…</p>}>
      <TournamentForm />
    </Suspense>
  );
}
