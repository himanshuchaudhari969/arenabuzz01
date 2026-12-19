import { Suspense } from "react";
import ContentForm from "@/components/admin/manage/ContentForm";

// ContentForm reads ?game= from the URL, so it needs a Suspense boundary.
export default function NewVideoPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-center text-muted">Loading…</p>}>
      <ContentForm kind="videos" />
    </Suspense>
  );
}
