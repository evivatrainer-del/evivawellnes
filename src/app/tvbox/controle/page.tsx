// Controle da TV Box (módulo academia-modulos/tvbox): celular do coach.
import type { Metadata } from "next";
import { PaginaControle } from "@/modulos/tvbox/Paginas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Controle da TV", robots: { index: false, follow: false } };

export default PaginaControle;
