// The first column stays in place while the table scrolls sideways on phones.
export const FIRST_COLUMN = "sticky left-0 bg-white pr-2 pl-3 sm:pl-5";

// A table inside a profile's card. Its scroll box reaches the edges of the card.
export default function ScrollTable({ minWidth, children }) {
  return (
    <div className="-mx-3 overflow-x-auto sm:-mx-5">
      <table className="w-full border-collapse text-[15px]" style={{ minWidth }}>
        {children}
      </table>
    </div>
  );
}
