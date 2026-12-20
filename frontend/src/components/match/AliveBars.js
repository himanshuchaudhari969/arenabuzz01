// One upright bar per player, like a broadcast overlay: green = alive, grey = eliminated.
export default function AliveBars({ alive, total = 4 }) {
  return (
    <div role="img" aria-label={`${alive} of ${total} alive`} className="flex items-center gap-[3px]">
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          className={`h-[18px] w-[5px] rounded-[2px] ${index < alive ? "bg-brand" : "bg-field-line"}`}
        />
      ))}
    </div>
  );
}
