// Groups items into a Map. Keys are strings, so ObjectIds group correctly.
export function groupBy(items, getKey) {
  const groups = new Map();
  for (const item of items) {
    const key = String(getKey(item));
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return groups;
}
