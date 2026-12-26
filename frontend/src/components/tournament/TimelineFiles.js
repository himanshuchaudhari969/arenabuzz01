import { timelinesOf } from "@/lib/timelines";

const button = "flex min-h-11 flex-1 items-center justify-center rounded-lg px-4 text-sm font-semibold";

// Tournament timelines of one game, to read in the browser or to download as a PDF.
export default function TimelineFiles({ game }) {
  const timelines = timelinesOf(game.slug);
  if (timelines.length === 0) return null;

  return (
    <section className="mb-7">
      <h2 className="mb-3 text-[13px] font-bold tracking-wider text-ink-soft uppercase">Timelines and winners</h2>
      <ul className="grid gap-4 sm:grid-cols-2">
        {timelines.map(({ title, text, file }) => (
          <li key={file} className="flex flex-col gap-3 rounded-card border border-line bg-white p-4">
            <div className="grow">
              <h3 className="font-bold">{title}</h3>
              <p className="mt-0.5 text-[13px] text-muted">{text}</p>
            </div>
            <div className="flex gap-3">
              <a
                href={file}
                target="_blank"
                rel="noopener"
                aria-label={`View ${title} (PDF)`}
                className={`${button} bg-brand text-white hover:bg-brand-dark`}
              >
                View
              </a>
              <a
                href={file}
                download
                aria-label={`Download ${title} (PDF)`}
                className={`${button} border border-line hover:bg-page`}
              >
                Download PDF
              </a>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
