// TV Box (módulo academia-modulos/tvbox): TV da academia, sem login.
import type { Metadata, Viewport } from "next";
import { PaginaTv } from "@/modulos/tvbox/Paginas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "TV Box", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#000000" };

export default PaginaTv;
