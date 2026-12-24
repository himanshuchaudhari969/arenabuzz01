import Link from "next/link";

const button = "inline-flex h-11 items-center rounded-lg px-5 text-sm font-bold";

// A centred message that fills an empty page: errors and "page not found".
// onRetry (optional): shows the "Try again" button.
export default function Notice({ title, children, onRetry, homeHref = "/" }) {
  return (
    <section className="mx-auto my-10 max-w-md px-4 text-center">
      <div className="rounded-card border border-line bg-white px-6 py-10">
        <h1 className="text-xl font-extrabold">{title}</h1>
        <div className="mt-2 text-sm text-muted">{children}</div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {onRetry && (
            <button type="button" onClick={onRetry} className={`${button} bg-brand text-white hover:bg-brand-dark`}>
              Try again
            </button>
          )}
          <Link
            href={homeHref}
            className={`${button} ${onRetry ? "border border-line bg-white hover:border-brand" : "bg-brand text-white hover:bg-brand-dark"}`}
          >
            Go to home
          </Link>
        </div>
      </div>
    </section>
  );
}
