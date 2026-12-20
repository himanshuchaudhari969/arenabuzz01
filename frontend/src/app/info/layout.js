import Image from "next/image";
import Link from "next/link";
import SiteFooter from "@/components/site/SiteFooter";
import SiteMenu from "@/components/site/SiteMenu";

// Info pages (About us, Get support, Advertise with us) belong to no game,
// so they get a short header: the ☰ menu and the logo.
export default function InfoLayout({ children }) {
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 sm:gap-4 sm:px-6">
          {/* ☰ and logo sit close together; the ☰ icon lines up with the content below */}
          <div className="-ml-2.5 flex items-center gap-1">
            <SiteMenu />
            <Link href="/bgmi" aria-label="ArenaBuzz home">
              <Image
                src="/images/logo-header.png"
                alt="ArenaBuzz"
                width={418}
                height={168}
                className="h-11 w-auto sm:h-14"
              />
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
