import AdminBar from "@/components/admin/AdminBar";

export const metadata = {
  title: "Admin · ArenaBuzz",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }) {
  return (
    <>
      <AdminBar />
      <main className="flex-1">{children}</main>
    </>
  );
}
