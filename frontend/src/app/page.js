import { redirect } from "next/navigation";

// The site opens on BGMI. The game switch in the header goes to Free Fire.
export default function RootPage() {
  redirect("/bgmi");
}
