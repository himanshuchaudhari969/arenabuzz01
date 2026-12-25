// A column header that is short on phones ("Fin") and full from the sm breakpoint up ("Finish").
// Screen readers always get the full word.
export default function ShortLabel({ short, full }) {
  return (
    <>
      <span className="sm:hidden" aria-hidden="true" title={full}>
        {short}
      </span>
      <span className="sr-only sm:not-sr-only">{full}</span>
    </>
  );
}
