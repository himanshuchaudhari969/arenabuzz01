import { Suspense } from "react";
import AdminBar from "@/components/admin/AdminBar";
import AdminTabs from "@/components/admin/AdminTabs";

export const metadata = {
  title: "Admin · ArenaBuzz",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }) {
  return (
    <>
      <AdminBar />
      <Suspense fallback={null}>
        <AdminTabs />
      </Suspense>
      <main className="flex-1">{children}</main>
    </>
  );
}
