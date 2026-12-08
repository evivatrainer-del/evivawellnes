import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { desafioAtivo, timePorId, datasDeCheckin, pontosNoDesafio } from "@/lib/db";
import Link from "next/link";
import { TrocarSenha } from "@/components/clube/TrocarSenha";
import { habitosNoPeriodo, hojeBrt, registrosDaAluna, somarDias } from "@/lib/jornada";
import { contaComoCuidado } from "@/lib/jardim";

export const dynamic = "force-dynamic";

// dia local no horário de Brasília (UTC-3) em yyyy-mm-dd
function diaLocal(desloca = 0) {
  return new Date(Date.now() - 3 * 3600_000 - desloca * 86400_000)
    .toISOString()
    .slice(0, 10);
}

// sequência atual e melhor sequência a partir das datas com check-in
function sequencias(datas: string[]) {
  const set = new Set(datas);
  let atual = 0;
  // âncora: hoje conta se treinou; senão a sequência ainda vale até ontem
  let inicio = set.has(diaLocal(0)) ? 0 : 1;
  for (let i = inicio; set.has(diaLocal(i)); i++) atual++;

  let melhor = 0;
  for (const d of set) {
    const anterior = new Date(new Date(d + "T12:00:00Z").getTime() - 86400_000)
      .toISOString()
      .slice(0, 10);
    if (set.has(anterior)) continue; // não é início de sequência
    let tam = 1;
    let cursor = d;
    for (;;) {
      const proximo = new Date(new Date(cursor + "T12:00:00Z").getTime() + 86400_000)
        .toISOString()
        .slice(0, 10);
      if (!set.has(proximo)) break;
      tam++;
      cursor = proximo;
    }
    if (tam > melhor) melhor = tam;
  }
  return { atual, melhor };
}

export default async function PerfilPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");

  const hoje = hojeBrt();
  const [desafio, time, fotos, habitos, registros] = await Promise.all([
    desafioAtivo(),
    user.team_id ? timePorId(user.team_id) : Promise.resolve(null),
    datasDeCheckin(user.id),
    habitosNoPeriodo(user.id, somarDias(hoje, -120), hoje),
    registrosDaAluna(user.id, 200),
  ]);
  // A sequência é de dias CUIDADOS (qualquer hábito da árvore ou foto postada),
  // a mesma régua da árvore — não só das fotos.
  const cuidados = habitos.filter(contaComoCuidado);
  const datas = [...new Set([...fotos, ...cuidados.map((h) => h.data)])];
  const diasTreino = new Set([...cuidados.filter((h) => h.tipo === "treino").map((h) => h.data)]);
  const placar = desafio
    ? await pontosNoDesafio(user.id, desafio.id)
    : { pontos: 0, checkins: 0 };
  const { atual, melhor } = sequencias(datas);
  const setDatas = new Set(datas);

  // calendário das últimas 4 semanas (28 dias), do mais antigo para o mais novo
  const calendario = Array.from({ length: 28 }, (_, i) => {
    const dia = diaLocal(27 - i);
    return { dia, cuidou: setDatas.has(dia), treinou: diasTreino.has(dia), hoje: dia === diaLocal(0) };
  });

  const desde = new Date(user.criado_em).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });

  const STATS = [
    { rotulo: "Sequência atual", valor: atual, sufixo: atual === 1 ? "dia" : "dias" },
    { rotulo: "Melhor sequência", valor: melhor, sufixo: melhor === 1 ? "dia" : "dias" },
    { rotulo: "Treinos registrados", valor: registros.length, sufixo: "" },
    { rotulo: "Pontos no desafio", valor: placar.pontos, sufixo: "pts" },
  ];

  return (
    <div>
      <div className="flex items-center gap-4">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[conic-gradient(from_210deg,#c992a4,#dcb3c0,#9cc5ae,#c992a4)] p-[3px]">
          <span className="flex h-full w-full items-center justify-center rounded-full bg-gray-900 font-nacelle text-xl font-semibold text-indigo-300">
            {user.nome
              .split(" ")
              .slice(0, 2)
              .map((p) => p[0])
              .join("")
              .toUpperCase()}
          </span>
        </span>
        <div>
          <h1 className="font-nacelle text-2xl font-semibold text-gray-100">{user.nome}</h1>
          <p className="text-sm text-gray-500">
            {time ? time.nome : "Sem equipe"} · no Clube desde {desde}
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        {STATS.map((s) => (
          <div key={s.rotulo} className="rounded-2xl bg-gray-800 p-px">
            <div className="rounded-[inherit] bg-gray-950 p-4">
              <p className="font-nacelle text-3xl font-semibold text-indigo-400">
                {s.valor}
                {s.sufixo && (
                  <span className="ml-1 text-sm font-normal text-gray-500">{s.sufixo}</span>
                )}
              </p>
              <p className="mt-1 text-xs uppercase tracking-widest text-gray-500">{s.rotulo}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-2xl bg-gray-800 p-px">
        <div className="rounded-[inherit] bg-gray-950 p-5">
          <p className="mb-3 text-xs font-medium uppercase tracking-widest text-gray-500">
            Últimas 4 semanas
          </p>
          <div className="grid grid-cols-7 gap-1.5">
            {calendario.map((c) => (
              <span
                key={c.dia}
                title={c.dia.split("-").reverse().join("/")}
                className={`aspect-square rounded-md ${
                  c.treinou
                    ? "bg-[#c992a4]"
                    : c.cuidou
                      ? "bg-[#6a9a7b]"
                      : c.hoje
                        ? "border border-indigo-400/60 bg-gray-900"
                        : "bg-gray-900"
                }`}
              />
            ))}
          </div>
          <p className="mt-3 text-xs text-gray-600">
            Cada quadrado é um dia: rosé é dia de treino, verde é dia em que
            você cuidou da sua árvore com outros hábitos.
          </p>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-2">
        <Link href="/clube/app/anamnese" className="btn-ghost !text-xs">Minha anamnese</Link>
        <Link href="/parq" className="btn-ghost !text-xs">Ficha de saúde (PARQ)</Link>
        <Link href="/clube/app/plano" className="btn-ghost !text-xs">Meu plano</Link>
        <Link href="/clube/app/investimento" className="btn-ghost !text-xs">Planos e investimento</Link>
        <Link href="/clube/app/selecao" className="btn-ghost !text-xs">Minha equipe</Link>
      </div>
      <TrocarSenha />
    </div>
  );
}
