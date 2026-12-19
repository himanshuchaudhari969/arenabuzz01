import { Suspense } from "react";
import TournamentEditor from "@/components/admin/manage/TournamentEditor";

// TournamentEditor reads the tournament id from the URL, so it needs a Suspense boundary.
export default function EditTournamentPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-center text-muted">Loading…</p>}>
      <TournamentEditor />
    </Suspense>
  );
}
