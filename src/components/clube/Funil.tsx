import type { FunilDoSite } from "@/lib/db";

// O funil do agendamento, lido dos eventos anônimos do site (eventos_funil).
//
// Existe para responder a pergunta que acesso sem lead deixa aberta: o
// problema é o modal não ser aberto, ou uma tela específica espantando
// gente? Aqui as duas hipóteses viram número, sempre do momento (a página do
// admin é force-dynamic).
//
// A barra é relativa a quem ABRIU o modal, não ao tráfego do site — tráfego
// é assunto do GA4. Este bloco mede só o que acontece DENTRO do modal.

// Nome de cada tela do modal como o dono entende, não como o código chama.
const NOME_ETAPA: Record<string, string> = {
  mod: "escolher a modalidade",
  dia: "escolher o dia",
  hora: "escolher a hora",
  nome: "digitar o nome",
  tel: "digitar o WhatsApp",
  email: "digitar o email",
  cpf: "digitar o CPF",
  nascimento: "data de nascimento",
  cep: "digitar o CEP",
  objetivo: "escolher o objetivo",
  exp: "contar a experiência",
  lesao: "informar lesão",
  final: "tela final (antes do zap)",
};

export function Funil({ funil }: { funil: FunilDoSite }) {
  const base = funil.abriram;

  return (
    <section className="rounded-2xl border border-gray-800 p-5">
      <h3 className="font-nacelle text-base font-semibold text-gray-100">
        Funil do site
      </h3>
      <p className="mt-1 text-xs text-gray-500">
        {base === 0
          ? `Ninguém abriu o modal de agendamento nos últimos ${funil.dias} dias — se o site está com acesso, o problema é a página não convidar o clique.`
          : `O que acontece dentro do modal de agendamento, últimos ${funil.dias} dias. Cada linha é gente de verdade — a mesma pessoa só conta uma vez por abertura.`}
      </p>

      {base > 0 && (
        <>
          <div className="mt-4 space-y-2">
            {funil.marcos.map((m) => (
              <div key={m.rotulo} className="flex items-center gap-3">
                <span className="w-8 shrink-0 text-right font-mono text-sm text-gray-100 tabular-nums">
                  {m.sessoes}
                </span>
                <div className="relative h-6 flex-1 overflow-hidden rounded bg-gray-900">
                  <div
                    className="h-full rounded border-l-2 border-indigo-500 bg-indigo-500/25"
                    style={{ width: `${Math.max((m.sessoes / base) * 100, 2)}%` }}
                  />
                  <span className="absolute inset-y-0 left-2 flex items-center text-xs text-gray-300">
                    {m.rotulo}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div>
              <h4 className="text-[10px] uppercase tracking-widest text-gray-500">
                Por onde abriram
              </h4>
              <ul className="mt-2 space-y-1">
                {funil.porOrigem.map((o) => (
                  <li key={o.origem} className="flex justify-between text-sm">
                    <span className="text-gray-300">{o.origem}</span>
                    <span className="font-mono text-gray-100 tabular-nums">
                      {o.sessoes}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-[10px] uppercase tracking-widest text-gray-500">
                Onde desistiram
              </h4>
              {funil.desistencias.length === 0 ? (
                <p className="mt-2 text-sm text-gray-500">
                  Ninguém desistiu no meio — todo mundo que abriu foi até o fim.
                </p>
              ) : (
                <ul className="mt-2 space-y-1">
                  {funil.desistencias.map((d) => (
                    <li key={d.etapa} className="flex justify-between text-sm">
                      <span className="text-gray-300">
                        {NOME_ETAPA[d.etapa] ?? d.etapa}
                      </span>
                      <span className="font-mono text-gray-100 tabular-nums">
                        {d.sessoes}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
