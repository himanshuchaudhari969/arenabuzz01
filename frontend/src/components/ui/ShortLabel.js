// A column header that is short on phones ("Fin") and full from the sm breakpoint up ("Finish").
export default function ShortLabel({ short, full }) {
  return (
    <>
      <span className="sm:hidden" title={full}>
        {short}
      </span>
      <span className="hidden sm:inline">{full}</span>
    </>
  );
}
