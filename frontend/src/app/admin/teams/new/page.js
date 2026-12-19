import { Suspense } from "react";
import TeamForm from "@/components/admin/manage/TeamForm";

// TeamForm reads ?game= from the URL, so it needs a Suspense boundary.
export default function NewTeamPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-center text-muted">Loading…</p>}>
      <TeamForm />
    </Suspense>
  );
}
