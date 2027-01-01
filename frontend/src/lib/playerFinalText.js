// One grand final's kills as text for the admin form: one player per line, "Name, Kills" and, for a player with a
// profile, their IGN on the site.
export const finalToText = (rows) =>
  rows.map((row) => [row.name, row.kills, ...(row.ign ? [row.ign] : [])].join(", ")).join("\n");

// Throws an error that names the line when a line is not complete.
export function textToFinal(text) {
  return text
    .split("\n")
    .map((line, index) => ({ line: line.trim(), place: index + 1 }))
    .filter(({ line }) => line)
    .map(({ line, place }) => {
      const [name, kills, ign = "", ...extra] = line.split(",").map((part) => part.trim());
      if (!name || !/^\d+$/.test(kills ?? "") || extra.length > 0) throw new Error(`Line ${place}: write Name, Kills, IGN`);
      return { name, kills: Number(kills), ign };
    });
}
