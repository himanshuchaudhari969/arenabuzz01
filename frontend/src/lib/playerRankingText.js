// The player ranking as text for the admin form: one player per line, best first.
// "Name, Matches, Finishes, K/D, MVP, Score" and, for a player with a profile, their IGN on the site.
const NUMBERS = ["matches", "finishes", "kd", "mvps", "score"];

export const rowsToText = (rows) =>
  rows.map((row) => [row.name, ...NUMBERS.map((key) => row[key]), ...(row.ign ? [row.ign] : [])].join(", ")).join("\n");

// Throws an error that names the line when a line is not complete.
export function textToRows(text) {
  return text
    .split("\n")
    .map((line, index) => ({ line: line.trim(), place: index + 1 }))
    .filter(({ line }) => line)
    .map(({ line, place }) => {
      const [name, ...rest] = line.split(",").map((part) => part.trim());
      const values = rest.slice(0, NUMBERS.length);
      const isComplete = values.length === NUMBERS.length && values.every((v) => v !== "" && Number.isFinite(Number(v)));
      if (!name || !isComplete || rest.length > NUMBERS.length + 1) {
        throw new Error(`Line ${place}: write Name, Matches, Finishes, K/D, MVP, Score`);
      }
      return { name, ...Object.fromEntries(NUMBERS.map((key, i) => [key, Number(values[i])])), ign: rest[NUMBERS.length] ?? "" };
    });
}
