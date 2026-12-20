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
          <SiteMenu />
          <Link href="/bgmi" aria-label="ArenaBuzz home">
            <Image src="/images/logo.png" alt="ArenaBuzz" width={180} height={60} className="h-12 w-auto sm:h-[60px]" />
          </Link>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
