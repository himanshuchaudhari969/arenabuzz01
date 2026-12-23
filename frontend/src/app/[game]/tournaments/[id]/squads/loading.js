import { PageSkeleton } from "@/components/ui/Skeleton";

// Shown at once when a link to this page (or one of its tabs) is clicked, while the data loads.
export default function Loading() {
  return <PageSkeleton />;
}
