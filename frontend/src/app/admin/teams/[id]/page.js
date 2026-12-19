import { Suspense } from "react";
import TeamEditor from "@/components/admin/manage/TeamEditor";

// TeamEditor reads the team id from the URL, so it needs a Suspense boundary.
export default function EditTeamPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-center text-muted">Loading…</p>}>
      <TeamEditor />
    </Suspense>
  );
}
