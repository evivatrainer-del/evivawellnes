// MÓDULO COMPARTILHADO (academia-modulos/indicacoes) — não editar no site.
// Botão "Indique uma amiga e ganhe" (Início e Treinar). Some sozinho com o
// módulo desligado no site, SQL ainda não colado ou indicações pausadas no admin. `className`
// troca o visual inteiro, para o botão casar com os vizinhos da tela do site.

import Link from "next/link";
import { moduloLigado } from "@/modulos/ponte";
import { lerConfigIndicacaoDb, moduloNoAr } from "./db";

const PADRAO =
  "mt-2 flex min-h-12 w-full items-center justify-center rounded-xl border border-brand/50 bg-brand/10 text-sm font-semibold text-brand";

export async function BotaoIndicar({ className = PADRAO }: { className?: string }) {
  if (!moduloLigado("indicacoes")) return null;
  // sem o SQL colado o botão levaria para uma página "ainda não está no ar"
  const [noAr, cfg] = await Promise.all([moduloNoAr(), lerConfigIndicacaoDb()]);
  if (!noAr || !cfg.ligado) return null;
  return (
    <Link href="/clube/app/indicar" className={className} data-indicar>
      Indique uma amiga e ganhe
    </Link>
  );
}
