import Notice from "@/components/site/Notice";

// Any other address that does not exist.
export default function NotFound() {
  return (
    <Notice title="Page not found">
      <p>This page does not exist, or it was removed.</p>
    </Notice>
  );
}
