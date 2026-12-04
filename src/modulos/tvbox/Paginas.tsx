// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Páginas da TV Box. Cada site só aponta a rota para cá:
//   src/app/tvbox/page.tsx           → PaginaTv
//   src/app/tvbox/controle/page.tsx  → PaginaControle
// Marca, cor, logo, domínio e grade vêm da ponte.

import { Anton, Barlow } from "next/font/google";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DOMINIO, ehCoach, MARCA_TV, moduloLigado, SEMANA_TURMAS, usuarioAtual } from "@/modulos/ponte";
import { notFound } from "next/navigation";
import { hojeBrt } from "./grade";
import { aulaDoDia, diasPostados, lerLetreiro, proximosEventosLetreiro, segundaDa, somarDias } from "./db";
import { TELA_PRINCIPAL, telaValida } from "./timer";
import { TvBox } from "./TvBox";
import { ControleTv } from "./ControleTv";

// fontes da TV (as mesmas em todas as academias: leitura de longe)
const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton", display: "swap" });
const barlow = Barlow({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-barlow", display: "swap" });

const publico = () => ({ url: process.env.SUPABASE_URL ?? "", anon: process.env.SUPABASE_ANON_KEY ?? "" });

export async function PaginaTv({ searchParams }: { searchParams: Promise<{ tela?: string }> }) {
  if (!moduloLigado("tvbox")) notFound();
  const { tela } = await searchParams;
  const hoje = hojeBrt();
  const [{ dia }, letreiro, eventos] = await Promise.all([aulaDoDia(hoje), lerLetreiro(), proximosEventosLetreiro(hoje)]);
  const { url, anon } = publico();
  return (
    <div className={`${anton.variable} ${barlow.variable}`}>
      <TvBox
        url={url}
        anon={anon}
        tela={telaValida(tela) ?? TELA_PRINCIPAL}
        aulaHoje={dia?.aula ?? null}
        dataHoje={hoje}
        letreiro={letreiro}
        eventos={eventos}
        semana={SEMANA_TURMAS}
        marca={MARCA_TV}
      />
    </div>
  );
}

// Controle da TV (coach/admin), fora do layout do Clube: o coach abre só
// isto no celular durante a aula.
export async function PaginaControle({ searchParams }: { searchParams: Promise<{ tela?: string }> }) {
  if (!moduloLigado("tvbox")) notFound();
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar?volta=/tvbox/controle");
  if (!ehCoach(user)) redirect("/clube/app");
  const { tela: telaParam } = await searchParams;
  const tela = telaValida(telaParam) ?? TELA_PRINCIPAL;
  const hoje = hojeBrt();
  const segunda = segundaDa(hoje);
  const [{ dia }, dias] = await Promise.all([aulaDoDia(hoje), diasPostados(segunda, somarDias(segunda, 13))]);
  const { url, anon } = publico();
  return (
    <main className="mx-auto min-h-screen w-full max-w-md bg-black px-4 pb-10 pt-5">
      <header className="mb-5 flex items-center justify-between gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo de cada academia */}
        <img src={MARCA_TV.logo} alt={MARCA_TV.nome} className="h-8 w-auto max-w-[160px] object-contain" />
        <Link href="/tvbox" target="_blank" className="-mr-2 inline-flex min-h-11 items-center px-2 text-xs text-neutral-500 hover:text-neutral-300">
          abrir a TV ↗
        </Link>
      </header>
      <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">Coach · TV Box</p>
      <h1 className="display mt-1 text-3xl text-white">Controle da TV</h1>
      <p className="mt-2 mb-5 text-sm text-neutral-400">
        Escolha o bloco e dê o play: o relógio roda na TV. {tela !== TELA_PRINCIPAL && <span className="text-amber-300">Tela de teste: {tela}.</span>}
      </p>
      <ControleTv
        url={url}
        anon={anon}
        tela={tela}
        hoje={hoje}
        dias={dias.map((d) => ({ data: d.data, titulo: d.titulo }))}
        aulaHoje={dia?.aula ?? null}
        semana={SEMANA_TURMAS}
        dominio={DOMINIO}
      />
      <p className="mt-8 text-center text-xs text-neutral-600">
        <Link href="/clube/app/treinar/semana" className="hover:text-neutral-400">
          Postar ou editar a semana
        </Link>
        {" · "}
        <Link href="/clube/app" className="hover:text-neutral-400">
          ir para o Clube
        </Link>
      </p>
    </main>
  );
}
