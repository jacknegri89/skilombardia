import type { Metadata } from "next";
import { NotFoundSign } from "@/components/ui/NotFoundSign";

export const metadata: Metadata = { title: "Pagina non trovata" };

export default function NotFound() {
  return <NotFoundSign />;
}
