import Notice from "@/components/site/Notice";

// A match, team, player or tournament that does not exist (inside the site's header and footer).
export default function NotFound() {
  return (
    <Notice title="Page not found">
      <p>This page does not exist, or it was removed.</p>
    </Notice>
  );
}
