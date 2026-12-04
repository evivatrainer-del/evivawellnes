"use client";

import { useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { completarLead, registrarEventoFunil, salvarLead } from "@/lib/actions";
import { STUDIO, instagramLink, temWhatsapp, whatsappLink } from "@/lib/config";

// Captação em passos (estilo Typeform):
// fase da vida → nome → WhatsApp → email → perguntas opcionais (objetivo,
// momento do treino, lesão) → final.
//
// O LEAD É SALVO NA SAÍDA DA TELA DO WHATSAPP — nome + telefone é o mínimo
// que já vale um card no kanban. As telas seguintes completam o MESMO
// registro via completarLead; quem volta e corrige nome ou telefone também
// cai no update.
//
// A fase da vida vem PRIMEIRO de propósito: é um toque só, sem digitar, e é
// o dado que mais muda a conversa das coaches (a fase da vida muda o treino
// da mulher). Ela vai no campo `interesse` do lead.
//
// Cada abertura do modal ganha uma `sessao` anônima (uuid, sem cookie) e vai
// deixando eventos no funil: "abriu" (com a origem do botão), "etapa" a cada
// tela vista e "zap" no toque final do contato — é o que responde "em que
// passo as pessoas desistem?" no admin.

const FAIXAS = ["Até 34 anos", "35 a 44 anos", "45 a 54 anos", "55 anos ou mais"];

const OBJETIVOS = [
  "Ganhar força",
  "Condicionamento e disposição",
  "Emagrecer com saúde",
  "Performance (corrida, HYROX, provas)",
  "Saúde e longevidade",
];

const EXPERIENCIAS = [
  "Treino atualmente",
  "Parada há menos de 6 meses",
  "Parada há mais de 6 meses",
  "Nunca treinei com frequência",
];

type Etapa = "faixa" | "nome" | "tel" | "email" | "objetivo" | "exp" | "lesao" | "final";

const EXTRAS: Etapa[] = ["objetivo", "exp", "lesao"];

export function QueroComecar({
  className = "",
  origem = "site",
  children,
}: {
  className?: string;
  origem?: string; // etiqueta do lead no CRM
  children: ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const [faixa, setFaixa] = useState("");
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [objetivo, setObjetivo] = useState("");
  const [experiencia, setExperiencia] = useState("");
  const [lesao, setLesao] = useState("");
  const [lesaoSim, setLesaoSim] = useState(false);
  const [lesaoDetalhe, setLesaoDetalhe] = useState("");
  const [erro, setErro] = useState("");
  const [etapa, setEtapa] = useState<Etapa>("faixa");
  // promessa do insert do lead — as telas seguintes atualizam esse registro
  const leadSalvo = useRef<Promise<string | null> | null>(null);
  // identidade anônima de UMA abertura do modal, para os eventos do funil
  const sessaoRef = useRef("");

  const essenciais: Etapa[] = ["faixa", "nome", "tel", "email"];
  const ultimoEssencial = essenciais[essenciais.length - 1];
  const ordem: Etapa[] = [...essenciais, ...EXTRAS, "final"];
  const idxEtapa = ordem.indexOf(etapa);
  const naParteExtra = EXTRAS.includes(etapa);
  const interesseFinal = faixa;

  const CAMPOS: Record<string, {
    pergunta: string;
    ajuda?: string;
    valor: string;
    setar: (v: string) => void;
    tipo: string;
    inputMode?: "numeric";
    placeholder: string;
    valida: (v: string) => string;
  }> = {
    nome: {
      pergunta: "Como você se chama?",
      valor: nome,
      setar: setNome,
      tipo: "text",
      placeholder: "Seu nome",
      valida: (v) => (v.trim().length >= 2 ? "" : "Conta para gente o seu nome."),
    },
    tel: {
      pergunta: `Prazer${nome ? `, ${nome.split(" ")[0]}` : ""}! Qual o seu WhatsApp?`,
      ajuda: "É por lá que a Lu e a Karla vão falar com você.",
      valor: telefone,
      setar: setTelefone,
      tipo: "tel",
      placeholder: "(62) 99999-9999",
      valida: (v) => (v.replace(/\D/g, "").length >= 10 ? "" : "Coloca o número com DDD."),
    },
    email: {
      pergunta: "E o seu e-mail?",
      ajuda: "Para você receber as novidades da plataforma em primeira mão.",
      valor: email,
      setar: setEmail,
      tipo: "email",
      placeholder: "voce@email.com",
      valida: (v) =>
        /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim()) ? "" : "Esse e-mail não parece válido.",
    },
  };

  // Avanço de tela SEMPRE por aqui: registra o evento "etapa" do funil junto.
  const irPara = (prox: Etapa) => {
    registrarEventoFunil({ sessao: sessaoRef.current, evento: "etapa", etapa: prox, origem });
    setEtapa(prox);
  };
  const anterior = () => {
    setErro("");
    setEtapa(ordem[Math.max(0, idxEtapa - 1)]);
  };

  const atualizarLead = (extras: Parameters<typeof completarLead>[1]) => {
    void leadSalvo.current?.then((id) => {
      if (id) void completarLead(id, extras);
    });
  };

  const avancarCampo = () => {
    const c = CAMPOS[etapa];
    const msg = c.valida(c.valor);
    if (msg) {
      setErro(msg);
      return;
    }
    setErro("");
    if (etapa === "tel") {
      if (!leadSalvo.current) {
        leadSalvo.current = salvarLead({ nome, telefone, email: "", interesse: interesseFinal, origem });
      } else {
        atualizarLead({ nome, telefone });
      }
    }
    if (etapa === "email") atualizarLead({ email });
    irPara(ordem[idxEtapa + 1]);
  };

  const salvarExtras = (lesaoResp: string) => {
    if (!objetivo && !experiencia && !lesaoResp) return;
    atualizarLead({ objetivo, experiencia, lesao: lesaoResp });
  };
  const concluirExtras = (lesaoResp: string) => {
    setLesao(lesaoResp);
    salvarExtras(lesaoResp);
    irPara("final");
  };
  const pularExtras = () => {
    salvarExtras("");
    irPara("final");
  };

  const abrir = () => {
    setAberto(true);
    setFaixa("");
    setObjetivo("");
    setExperiencia("");
    setLesao("");
    setLesaoSim(false);
    setLesaoDetalhe("");
    setErro("");
    leadSalvo.current = null;
    setEtapa("faixa");
    sessaoRef.current = crypto.randomUUID();
    registrarEventoFunil({ sessao: sessaoRef.current, evento: "abriu", etapa: "faixa", origem });
  };

  // Sem WhatsApp oficial configurado, o fim leva para o Instagram — o lead já
  // está salvo no kanban de qualquer jeito.
  const zap = temWhatsapp()
    ? whatsappLink(
        `Oi, EVIVA! Quero fazer parte da plataforma.\nNome: ${nome}\nWhatsApp: ${telefone}\nE-mail: ${email}` +
          (faixa ? `\nFase: ${faixa}` : "") +
          (objetivo ? `\nObjetivo: ${objetivo}` : "") +
          (experiencia ? `\nMomento: ${experiencia}` : "") +
          (lesao ? `\nLesão/limitação: ${lesao}` : ""),
      )
    : instagramLink;

  const botoesGrandes =
    "cursor-pointer rounded-lg border border-gray-700 py-3 px-3 text-center font-medium text-gray-200 transition hover:border-indigo-500 hover:bg-indigo-500 hover:text-white";

  return (
    <>
      <button type="button" onClick={abrir} className={`cursor-pointer ${className}`}>
        {children}
      </button>

      {/* Portal no body: ancestrais com transform (ex: animação do AOS)
          viram containing block e prendem o `fixed` dentro deles */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
        {aberto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-gray-950/80 p-5 backdrop-blur-sm"
            onClick={() => setAberto(false)}
          >
            <motion.div
              initial={{ y: 24, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 24, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="max-h-[85svh] w-full max-w-md overflow-y-auto rounded-2xl bg-gray-800 p-px"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="rounded-[inherit] bg-gray-950 p-6">
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    {[...essenciais, "final" as Etapa].map((_, i) => (
                      <span
                        key={i}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          naParteExtra || etapa === "final" || i <= idxEtapa
                            ? "w-6 bg-indigo-500"
                            : "w-3 bg-gray-700"
                        }`}
                      />
                    ))}
                    {naParteExtra && (
                      <span className="ml-1 text-xs text-gray-500">
                        opcional · {EXTRAS.indexOf(etapa) + 1} de {EXTRAS.length}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setAberto(false)}
                    className="cursor-pointer text-sm text-gray-500 transition hover:text-gray-300"
                    aria-label="Fechar"
                  >
                    Fechar
                  </button>
                </div>

                {interesseFinal && (
                  <p className="mb-3 inline-block max-w-full truncate rounded-full border border-gray-700/60 bg-gray-800/60 px-3 py-1 text-xs text-indigo-200/80">
                    {interesseFinal}
                  </p>
                )}

                <AnimatePresence mode="wait">
                  {etapa === "faixa" ? (
                    <motion.div
                      key="faixa"
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      transition={{ duration: 0.2 }}
                    >
                      <p className="mb-1 font-nacelle text-2xl font-semibold text-gray-100">
                        Que bom ter você aqui.
                      </p>
                      <p className="mb-4 text-sm text-indigo-200/65">
                        Para começar: em que fase da vida você está?
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {FAIXAS.map((f) => (
                          <button
                            key={f}
                            onClick={() => {
                              setFaixa(f);
                              irPara("nome");
                            }}
                            className={botoesGrandes}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  ) : etapa === "objetivo" ? (
                    <motion.div
                      key="objetivo"
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      transition={{ duration: 0.2 }}
                    >
                      <p className="mb-1 font-nacelle text-xl font-semibold text-gray-100">
                        Quer nos contar mais sobre você?
                      </p>
                      <p className="mb-4 text-sm text-indigo-200/65">
                        São 3 toques, uns 20 segundos — e ajudam a Lu e a
                        Karla a pensar o seu treino desde o primeiro contato.
                      </p>
                      <p className="mb-3 text-sm font-medium text-gray-300">
                        Qual o seu principal objetivo?
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                        {OBJETIVOS.map((o) => (
                          <button
                            key={o}
                            onClick={() => {
                              setObjetivo(o);
                              irPara("exp");
                            }}
                            className={botoesGrandes}
                          >
                            {o}
                          </button>
                        ))}
                      </div>
                      <button
                        onClick={pularExtras}
                        className="mt-4 cursor-pointer text-sm text-gray-500 transition hover:text-gray-300"
                      >
                        Pular -&gt;
                      </button>
                    </motion.div>
                  ) : etapa === "exp" ? (
                    <motion.div
                      key="exp"
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      transition={{ duration: 0.2 }}
                    >
                      <p className="mb-4 font-nacelle text-xl font-semibold text-gray-100">
                        Como está o seu treino hoje?
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                        {EXPERIENCIAS.map((e) => (
                          <button
                            key={e}
                            onClick={() => {
                              setExperiencia(e);
                              irPara("lesao");
                            }}
                            className={botoesGrandes}
                          >
                            {e}
                          </button>
                        ))}
                      </div>
                      <div className="mt-4 flex items-center justify-between">
                        <button
                          onClick={anterior}
                          className="cursor-pointer text-sm text-gray-500 transition hover:text-gray-300"
                        >
                          &larr; Voltar
                        </button>
                        <button
                          onClick={pularExtras}
                          className="cursor-pointer text-sm text-gray-500 transition hover:text-gray-300"
                        >
                          Pular -&gt;
                        </button>
                      </div>
                    </motion.div>
                  ) : etapa === "lesao" ? (
                    <motion.div
                      key="lesao"
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      transition={{ duration: 0.2 }}
                    >
                      <p className="mb-4 font-nacelle text-xl font-semibold text-gray-100">
                        Alguma lesão ou limitação no corpo?
                      </p>
                      {!lesaoSim ? (
                        <>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => concluirExtras("Não")}
                              className={botoesGrandes}
                            >
                              Não
                            </button>
                            <button
                              onClick={() => setLesaoSim(true)}
                              className={botoesGrandes}
                            >
                              Sim
                            </button>
                          </div>
                          <button
                            onClick={anterior}
                            className="mt-4 cursor-pointer text-sm text-gray-500 transition hover:text-gray-300"
                          >
                            &larr; Voltar
                          </button>
                        </>
                      ) : (
                        <>
                          <input
                            autoFocus
                            type="text"
                            value={lesaoDetalhe}
                            placeholder="Qual? Ex: joelho, ombro, coluna…"
                            onChange={(e) => setLesaoDetalhe(e.target.value)}
                            onKeyDown={(e) =>
                              e.key === "Enter" &&
                              concluirExtras(
                                lesaoDetalhe.trim() ? `Sim — ${lesaoDetalhe.trim()}` : "Sim"
                              )
                            }
                            className="field"
                          />
                          <div className="mt-5 flex items-center justify-between">
                            <button
                              onClick={() => setLesaoSim(false)}
                              className="cursor-pointer text-sm text-gray-500 transition hover:text-gray-300"
                            >
                              &larr; Voltar
                            </button>
                            <button
                              onClick={() =>
                                concluirExtras(
                                  lesaoDetalhe.trim() ? `Sim — ${lesaoDetalhe.trim()}` : "Sim"
                                )
                              }
                              className="btn-brand"
                            >
                              Concluir -&gt;
                            </button>
                          </div>
                        </>
                      )}
                    </motion.div>
                  ) : etapa !== "final" ? (
                    <motion.div
                      key={etapa}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      transition={{ duration: 0.2 }}
                    >
                      <p className="mb-1 font-nacelle text-xl font-semibold text-gray-100">
                        {CAMPOS[etapa].pergunta}
                      </p>
                      {CAMPOS[etapa].ajuda ? (
                        <p className="mb-4 text-sm text-indigo-200/65">{CAMPOS[etapa].ajuda}</p>
                      ) : (
                        <div className="mb-4" />
                      )}
                      <input
                        autoFocus
                        type={CAMPOS[etapa].tipo}
                        inputMode={CAMPOS[etapa].inputMode}
                        value={CAMPOS[etapa].valor}
                        placeholder={CAMPOS[etapa].placeholder}
                        onChange={(e) => CAMPOS[etapa].setar(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && avancarCampo()}
                        className="field"
                      />
                      {erro && <p className="mt-2 text-sm text-red-400">{erro}</p>}
                      <div className="mt-5 flex items-center justify-between">
                        {idxEtapa > 0 ? (
                          <button
                            onClick={anterior}
                            className="cursor-pointer text-sm text-gray-500 transition hover:text-gray-300"
                          >
                            &larr; Voltar
                          </button>
                        ) : (
                          <span />
                        )}
                        <button onClick={avancarCampo} className="btn-brand">
                          {etapa === ultimoEssencial ? "Concluir" : "Próxima"} -&gt;
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="final"
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.25 }}
                      className="text-center"
                    >
                      <p className="font-nacelle text-xl font-semibold text-gray-100">
                        Você está na lista, {nome.split(" ")[0]}
                      </p>
                      <p className="mt-2 text-sm text-indigo-200/65">
                        {temWhatsapp()
                          ? "Aperta o botão e manda a mensagem: seus dados já vão junto, e a gente segue a conversa por lá."
                          : `A Lu e a Karla vão te chamar no WhatsApp. Enquanto isso, acompanha a ${STUDIO.nome} no Instagram.`}
                      </p>
                      {/*
                        O evento "zap" roda no MESMO gesto do toque no link —
                        é o marco final do funil. O <a> continua sendo um <a>:
                        virar navegação por promessa faria a WebView do
                        Instagram bloquear como popup.
                      */}
                      <a
                        href={zap}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-brand mt-5 w-full"
                        onClick={() => {
                          registrarEventoFunil({
                            sessao: sessaoRef.current,
                            evento: "zap",
                            etapa: "final",
                            origem,
                          });
                          setAberto(false);
                        }}
                      >
                        {temWhatsapp() ? "Falar no WhatsApp" : `Seguir @${STUDIO.instagram}`} -&gt;
                      </a>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </motion.div>
        )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
