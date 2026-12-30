// Finds rows of a ranking by name. Ignores capitals, spaces, dots and accents, so "8bit" finds "Team 8Bit"
// and "nsxzy" finds "NS.XZY".
const plain = (text) =>
  (text ?? "")
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, "")
    .toLowerCase();

// namesOf: the names a row can be found by. The rows keep their order, and so their real rank.
export function searchRows(rows, search, namesOf) {
  const query = plain(search);
  if (!query) return rows;
  return rows.filter((row) => namesOf(row).some((name) => plain(name).includes(query)));
}
