import { Suspense } from "react";
import PlayerEditor from "@/components/admin/manage/PlayerEditor";

// PlayerEditor reads the player id from the URL, so it needs a Suspense boundary.
export default function EditPlayerPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-center text-muted">Loading…</p>}>
      <PlayerEditor />
    </Suspense>
  );
}
