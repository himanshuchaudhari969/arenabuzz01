import { Suspense } from "react";
import ContentList from "@/components/admin/manage/ContentList";

// ContentList keeps the game and News/Videos choice in the URL, so it needs a Suspense boundary.
export default function AdminContentPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-center text-muted">Loading…</p>}>
      <ContentList />
    </Suspense>
  );
}
