import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { ADMIN_EMAILS } from "@/lib/config";
import {
  type Lead,
  desafioAtivo,
  funilDoSite,
  listarAtletas,
  listarCoaches,
  listarParq,
  numerosDaOperacao,
} from "@/lib/db";
import { AtletasAdmin } from "@/components/clube/AtletasAdmin";
import { CoachesAdmin } from "@/components/clube/CoachesAdmin";
import { Funil } from "@/components/clube/Funil";
import { PainelAdmin } from "@/components/clube/PainelAdmin";
import { PainelIndicacoes, resumoIndicacoes } from "@/modulos/indicacoes/PainelIndicacoes";
import { CrmAdmin } from "@/modulos/crm/CrmAdmin";
import { PainelPlanos } from "@/components/clube/PainelPlanos";
import { hojeSP, situacaoPlano } from "@/lib/acesso";
import { listarTodosLeads } from "@/modulos/crm/db";
import { contasDosLeads } from "@/lib/contas-crm";

export const dynamic = "force-dynamic";

const CHAVES_PARQ = [
  "coracao",
  "dor_peito_atividade",
  "dor_peito_recente",
  "tontura",
  "osso_articulacao",
  "remedio_pressao",
  "outra_razao",
] as const;

export default async function AdminPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!ADMIN_EMAILS.includes(user.email)) redirect("/clube/app");

  const desafio = await desafioAtivo();
  const [leads, numeros, coaches, parqs, atletas, funil] = await Promise.all([
    // TODOS os leads (tinha teto de 200 e o kanban parecia perder lead)
    listarTodosLeads<Lead>(),
    numerosDaOperacao(desafio?.id ?? null),
    listarCoaches(),
    listarParq(),
    listarAtletas(),
    funilDoSite(),
  ]);

  const agora = Date.now();
  const umDia = agora - 24 * 3600_000;
  const novos = leads.filter((l) => new Date(l.criado_em).getTime() > umDia).length;
  const parqsComRisco = parqs.filter((p) => CHAVES_PARQ.some((c) => p.respostas?.[c])).length;
  const hojeBr = hojeSP();
  const alunas = atletas.filter((a) => !ADMIN_EMAILS.includes(a.email));
  const emAtraso = alunas.filter((a) => situacaoPlano(a, hojeBr) === "vencido").length;

  const STATS: { rotulo: string; valor: number; destaque?: boolean; href?: string }[] = [
    { rotulo: "Planos em atraso", valor: emAtraso, destaque: emAtraso > 0, href: "#planos" },
    { rotulo: "Interessadas", valor: leads.length, href: "#leads-kanban" },
    { rotulo: "Nas últimas 24h", valor: novos, href: "#leads-kanban" },
    { rotulo: "Alunas no Clube", valor: numeros.atletas, href: "/clube/app/ranking" },
    { rotulo: "Treinos no desafio", valor: numeros.checkins, href: "/clube/app/ranking" },
    { rotulo: "PARQ respondidos", valor: parqs.length, href: "/clube/app/admin/parq" },
    {
      rotulo: "PARQ com risco",
      valor: parqsComRisco,
      destaque: parqsComRisco > 0,
      href: "/clube/app/admin/parq",
    },
  ];

  const indicacoes = await resumoIndicacoes();
  return (
    // O layout do Clube é max-w-2xl (feito para o app da aluna no celular). O
    // admin é tela de trabalho: no computador sai desse container e usa a
    // largura toda — senão o cabeçalho fica espremido e o kanban largo, sem
    // conversar um com o outro. No celular segue no fluxo normal.
    <div className="md:mx-[calc(50%-50vw)] md:w-screen md:px-6">
      <div className="mx-auto max-w-[1700px]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-nacelle text-2xl font-semibold text-gray-100">Admin</h1>
            <p className="mt-1 text-sm text-gray-500">
              Interessadas, alunas, treinos e números da EVIVA. Só admins veem esta página.
            </p>
          </div>
          {/* Ajuste pontual mora aqui em cima, à mão mas fora do caminho */}
          <div className="flex flex-wrap gap-2">
            <Link href="/clube/app/admin/alunas" className="btn btn-brand btn-sm">
              Alunas e treinos
            </Link>
            <Link href="/clube/app/admin/desafios" className="btn btn-ghost btn-sm">
              Desafios e prêmios
            </Link>
            <Link href="/clube/app/admin/treinos-prontos" className="btn btn-ghost btn-sm">
              Treinos prontos
            </Link>
            <Link href="/clube/app/admin/videos" className="btn btn-ghost btn-sm">
              Repertório de vídeos
            </Link>
            <Link href="/clube/app/treinar/semana" className="btn btn-ghost btn-sm">
              Treino da comunidade
            </Link>
            <Link href="/clube/app/admin/planos" className="btn btn-ghost btn-sm">
              Planos individuais
            </Link>
            <Link href="/clube/app/admin/parceiros" className="btn btn-ghost btn-sm">
              Parceiros
            </Link>
            <PainelAdmin
              rotulo="Funil do site"
              titulo="Funil do site"
              descricao="Quem abriu o formulário “Quero fazer parte”, até onde foi e quem chegou ao fim."
              largo
            >
              <Funil funil={funil} />
            </PainelAdmin>
            <PainelAdmin
              rotulo="Coaches"
              contagem={coaches.length}
              titulo="Coaches"
              descricao="Quem recebe a interessada pronta no WhatsApp."
            >
              <CoachesAdmin coaches={coaches} />
            </PainelAdmin>
            <PainelAdmin
              rotulo={indicacoes.aEntregar ? `Indicações · ${indicacoes.aEntregar} presente(s) a entregar` : "Indicações"}
              contagem={indicacoes.total}
              titulo="Indique uma amiga"
              descricao="O presente, a regra e quem indicou quem."
            >
              <PainelIndicacoes />
            </PainelAdmin>
            <PainelAdmin
              rotulo="Senhas"
              contagem={atletas.length}
              titulo="Alunas — senha"
              descricao="Destrava quem esqueceu a senha do Clube."
            >
              <AtletasAdmin atletas={atletas} />
            </PainelAdmin>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
          {STATS.map((s) => {
            const conteudo = (
              <div className="h-full rounded-[inherit] bg-gray-950 p-3">
                <p
                  className={`font-nacelle text-2xl font-semibold ${
                    s.destaque ? "text-red-400" : "text-indigo-400"
                  }`}
                >
                  {s.valor}
                </p>
                <p className="mt-0.5 break-words text-[10px] uppercase tracking-widest text-gray-500">
                  {s.rotulo}
                  {s.href && <span className="ml-1 text-gray-700">›</span>}
                </p>
              </div>
            );
            const classe = `rounded-2xl p-px ${s.destaque ? "bg-red-500/50" : "bg-gray-800"} ${
              s.href ? "block transition hover:bg-indigo-500/40" : ""
            }`;
            return s.href ? (
              <Link key={s.rotulo} href={s.href} className={classe}>
                {conteudo}
              </Link>
            ) : (
              <div key={s.rotulo} className={classe}>
                {conteudo}
              </div>
            );
          })}
        </div>

        <PainelPlanos alunas={alunas} hoje={hojeBr} />

        <h2
          id="leads-kanban"
          className="mb-3 mt-8 scroll-mt-6 font-nacelle text-lg font-semibold text-indigo-400"
        >
          Interessadas
          <span className="ml-2 text-sm font-normal text-gray-500">{leads.length} no total</span>
        </h2>
        {leads.length === 0 ? (
          <p className="rounded-2xl border border-gray-800 p-5 text-sm text-gray-500">
            Ninguém ainda. Cada mulher que preenche o “Quero fazer parte” no site
            aparece aqui na hora, com a fase da vida e o objetivo dela.
          </p>
        ) : (
          <CrmAdmin leads={leads} agora={agora} contas={contasDosLeads(leads, alunas)} hoje={hojeBr} />
        )}
      </div>
    </div>
  );
}
