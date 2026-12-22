// A team's name in tables: the short tag on phones (SP, A7, NGX: what the stream shows), so every
// points column fits without scrolling; the full name from the sm breakpoint up.
export default function TeamName({ team }) {
  return (
    <>
      <span className="sm:hidden">{team.shortName || team.name}</span>
      <span className="hidden sm:inline">{team.name}</span>
    </>
  );
}
