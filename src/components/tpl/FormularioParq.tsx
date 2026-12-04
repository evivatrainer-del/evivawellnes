"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { assinarParq } from "@/lib/actions";
import { STUDIO, temWhatsapp, whatsappLink } from "@/lib/config";
import { PERGUNTAS_PARQ, declaracaoParq, ehParqPositivo, type Signatario } from "@/lib/parq";
import { cpfValido, idade, mascaraCpf, soDigitos, validaNascimento } from "@/lib/pessoa";
import { Rubrica } from "./Rubrica";
// dados -> perguntas -> objetivos -> avaliacao -> identidade -> assinatura -> final
type Etapa = "dados" | "perguntas" | "objetivos" | "avaliacao" | "identidade" | "assinatura" | "final";

export function FormularioParq({
  matricula,
  nomeInicial,
  telefoneInicial,
  logado = false,
}: {
  matricula: string;
  nomeInicial: string;
  telefoneInicial: string;
  logado?: boolean;
}) {
  const [nome, setNome] = useState(nomeInicial);
  const [telefone, setTelefone] = useState(telefoneInicial);
  const [idx, setIdx] = useState(0);
  const [respostas, setRespostas] = useState<Record<string, boolean>>({});
  const [objetivos, setObjetivos] = useState("");
  const [querAvaliacao, setQuerAvaliacao] = useState(false);
  const [cpf, setCpf] = useState("");
  const [nascimento, setNascimento] = useState("");
  // idade() lê o relógio: calculado no onChange, nunca durante a render.
  const [menor, setMenor] = useState(false);
  const [respNome, setRespNome] = useState("");
  const [respCpf, setRespCpf] = useState("");
  const [respParentesco, setRespParentesco] = useState("");
  const [assinatura, setAssinatura] = useState<string | null>(null);
  const [aceite, setAceite] = useState(false);
  const [protocolo, setProtocolo] = useState("");
  const [comprovante, setComprovante] = useState("");
  const [etapa, setEtapa] = useState<Etapa>(
    nomeInicial && telefoneInicial ? "perguntas" : "dados"
  );
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  const pergunta = PERGUNTAS_PARQ[idx];
  const positivo = ehParqPositivo(respostas);

  const responder = (valor: boolean) => {
    setRespostas({ ...respostas, [pergunta.chave]: valor });
    if (idx + 1 < PERGUNTAS_PARQ.length) setIdx(idx + 1);
    else setEtapa("objetivos");
  };

  const confirmarDados = () => {
    if (nome.trim().length < 2) { setErro("Conta para gente o seu nome."); return; }
    if (soDigitos(telefone).length < 10) { setErro("Coloca o WhatsApp com DDD."); return; }
    setErro("");
    setEtapa("perguntas");
  };

  const mudarNascimento = (v: string) => {
    setNascimento(v);
    setMenor(/^\d{4}-\d{2}-\d{2}$/.test(v) ? idade(v) < 18 : false);
  };

  const confirmarIdentidade = () => {
    if (!cpfValido(cpf)) { setErro("Confere esse CPF."); return; }
    const eNascimento = validaNascimento(nascimento);
    if (eNascimento) { setErro(eNascimento); return; }
    if (menor) {
      if (respNome.trim().length < 2) { setErro("Falta o nome de quem é responsável."); return; }
      if (!cpfValido(respCpf)) { setErro("Confere o CPF do responsável."); return; }
      if (!respParentesco.trim()) { setErro("Diz qual o parentesco com a aluna."); return; }
    }
    setErro("");
    setEtapa("assinatura");
  };

  const signatario: Signatario = {
    nome: nome.trim(),
    cpf: soDigitos(cpf),
    nascimento,
    telefone: soDigitos(telefone),
    matricula,
    responsavel: menor
      ? { nome: respNome.trim(), cpf: soDigitos(respCpf), parentesco: respParentesco.trim() }
      : null,
  };

  const assinar = async () => {
    if (!assinatura) { setErro("Falta rubricar no quadro."); return; }
    if (!aceite) { setErro("Falta marcar o aceite da declaração."); return; }
    setErro("");
    setEnviando(true);
    const r = await assinarParq({
      matricula,
      nome: signatario.nome,
      telefone: signatario.telefone,
      cpf: signatario.cpf,
      nascimento,
      respostas,
      objetivos,
      querAvaliacao,
      responsavel: signatario.responsavel,
      assinaturaPng: assinatura,
      aceite,
    });
    setEnviando(false);
    if (!r.ok) { setErro(r.erro); return; }
    setProtocolo(r.protocolo);
    setComprovante(r.id);
    setEtapa("final");
  };

  const zapAvaliacao = whatsappLink(
    `Oi, EVIVA! Acabei de assinar o PARQ e quero agendar minha avaliação.\nNome: ${nome}\nWhatsApp: ${telefone}\nProtocolo: ${protocolo}`
  );

  const botoesGrandes =
    "cursor-pointer rounded-lg border border-gray-700 py-3 px-3 text-center font-medium text-gray-200 transition hover:border-indigo-500 hover:bg-indigo-500 hover:text-white";

  const passo = (n: number) => (
    <p className="mb-1 text-xs text-gray-500">Passo {n} de 5</p>
  );

  return (
    <AnimatePresence mode="wait">
      {etapa === "dados" ? (
        <motion.div key="dados" {...anima}>
          <p className="mb-4 font-nacelle text-xl font-semibold text-gray-100">
            Antes de começar, confirma seus dados
          </p>
          <input
            autoFocus
            type="text"
            value={nome}
            placeholder="Seu nome"
            onChange={(e) => setNome(e.target.value)}
            className="field mb-3"
          />
          <input
            type="tel"
            value={telefone}
            placeholder="Seu WhatsApp"
            onChange={(e) => setTelefone(e.target.value)}
            className="field"
          />
          {erro && <p className="mt-2 text-sm text-red-400">{erro}</p>}
          <button onClick={confirmarDados} className="btn-brand mt-5 w-full">
            Continuar -&gt;
          </button>
        </motion.div>
      ) : etapa === "perguntas" ? (
        <motion.div key={pergunta.chave} {...anima}>
          <p className="mb-1 text-xs text-gray-500">
            Pergunta {idx + 1} de {PERGUNTAS_PARQ.length}
          </p>
          <p className="mb-5 font-nacelle text-xl font-semibold text-gray-100">
            {pergunta.texto}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => responder(false)} className={botoesGrandes}>Não</button>
            <button onClick={() => responder(true)} className={botoesGrandes}>Sim</button>
          </div>
        </motion.div>
      ) : etapa === "objetivos" ? (
        <motion.div key="objetivos" {...anima}>
          {passo(2)}
          <p className="mb-1 font-nacelle text-xl font-semibold text-gray-100">
            Qual seu objetivo com o treino?
          </p>
          <p className="mb-4 text-sm text-indigo-200/65">
            Ajuda o coach a calibrar seu ciclo. Pode ser bem direto.
          </p>
          <textarea
            autoFocus
            value={objetivos}
            onChange={(e) => setObjetivos(e.target.value)}
            placeholder="Ex: emagrecer, ganhar força, voltar a me mexer, competir..."
            className="field min-h-[100px]"
          />
          <button onClick={() => setEtapa("avaliacao")} className="btn-brand mt-5 w-full">
            Próxima -&gt;
          </button>
        </motion.div>
      ) : etapa === "avaliacao" ? (
        <motion.div key="avaliacao" {...anima}>
          {passo(3)}
          <p className="mb-1 font-nacelle text-xl font-semibold text-gray-100">
            Tem interesse em fazer uma avaliação física?
          </p>
          <p className="mb-4 text-sm text-indigo-200/65">
            Mede composição corporal e ajuda a acompanhar sua evolução de perto.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => { setQuerAvaliacao(false); setEtapa("identidade"); }}
              className={botoesGrandes}
            >
              Não
            </button>
            <button
              onClick={() => { setQuerAvaliacao(true); setEtapa("identidade"); }}
              className={botoesGrandes}
            >
              Sim
            </button>
          </div>
        </motion.div>
      ) : etapa === "identidade" ? (
        <motion.div key="identidade" {...anima}>
          {passo(4)}
          <p className="mb-1 font-nacelle text-xl font-semibold text-gray-100">
            Quem está assinando
          </p>
          <p className="mb-4 text-sm text-indigo-200/65">
            O PARQ é documento — precisa identificar quem declarou.
          </p>
          <input
            autoFocus
            type="tel"
            inputMode="numeric"
            value={cpf}
            placeholder="CPF da aluna"
            onChange={(e) => setCpf(mascaraCpf(e.target.value))}
            className="field mb-3"
          />
          <label className="mb-1 block text-xs text-gray-500">Data de nascimento da aluna</label>
          <input
            type="date"
            value={nascimento}
            onChange={(e) => mudarNascimento(e.target.value)}
            className="field"
          />

          {menor && (
            <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
              <p className="text-sm font-semibold text-amber-300">
                Aluna menor de 18
              </p>
              <p className="mt-1 mb-3 text-xs text-amber-200/70">
                Nesse caso quem assina é o responsável legal — assinatura do
                próprio menor não vale.
              </p>
              <input
                type="text"
                value={respNome}
                placeholder="Nome completo do responsável"
                onChange={(e) => setRespNome(e.target.value)}
                className="field mb-2"
              />
              <input
                type="tel"
                inputMode="numeric"
                value={respCpf}
                placeholder="CPF do responsável"
                onChange={(e) => setRespCpf(mascaraCpf(e.target.value))}
                className="field mb-2"
              />
              <select
                value={respParentesco}
                onChange={(e) => setRespParentesco(e.target.value)}
                className="field"
              >
                <option value="">Parentesco com a aluna</option>
                <option value="mãe">Mãe</option>
                <option value="pai">Pai</option>
                <option value="responsável legal">Responsável legal</option>
              </select>
            </div>
          )}

          {erro && <p className="mt-2 text-sm text-red-400">{erro}</p>}
          <button onClick={confirmarIdentidade} className="btn-brand mt-5 w-full">
            Ir para assinatura -&gt;
          </button>
        </motion.div>
      ) : etapa === "assinatura" ? (
        <motion.div key="assinatura" {...anima}>
          {passo(5)}
          <p className="mb-1 font-nacelle text-xl font-semibold text-gray-100">
            Lê e assina
          </p>
          <p className="mb-3 text-sm text-indigo-200/65">
            É isso que fica registrado com sua assinatura.
          </p>

          <div className="max-h-52 overflow-y-auto rounded-xl border border-gray-800 bg-gray-900/40 p-3">
            <p className="whitespace-pre-line text-xs leading-relaxed text-gray-400">
              {declaracaoParq(signatario, respostas)}
            </p>
          </div>

          <label className="mt-3 flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={aceite}
              onChange={(e) => setAceite(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#c992a4]"
            />
            <span className="text-sm text-gray-300">
              Li a declaração acima e concordo com ela.
            </span>
          </label>

          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-gray-500">
              {menor ? "Rubrica do responsável" : "Sua rubrica"}
            </p>
            <Rubrica
              onChange={setAssinatura}
              nome={menor ? respNome : nome}
            />
          </div>

          {erro && <p className="mt-3 text-sm text-red-400">{erro}</p>}
          <button
            onClick={assinar}
            disabled={enviando || !aceite || !assinatura}
            className="btn-brand mt-4 w-full disabled:cursor-not-allowed disabled:opacity-40"
          >
            {enviando ? "Registrando..." : "Assinar meu PARQ"}
          </button>
          {/* Aviso ao titular no momento da coleta: resposta de saúde é dado
              sensível pela LGPD, então o aviso fica aqui e não só no rodapé. */}
          <p className="mt-2 text-center text-[11px] leading-relaxed text-gray-600">
            Assinatura eletrônica na forma da Lei 14.063/2020. Suas respostas de
            saúde são usadas só para avaliar sua prontidão para treino e ficam
            visíveis apenas para equipe técnica —{" "}
            <Link href="/privacidade" target="_blank" className="underline hover:text-gray-400">
              como tratamos seus dados
            </Link>
            .
          </p>
        </motion.div>
      ) : (
        <motion.div
          key="final"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25 }}
        >
          <p className="font-nacelle text-xl font-semibold text-gray-100">
            Assinado, {nome.split(" ")[0]}!
          </p>

          {protocolo ? (
            <div className="mt-3 rounded-xl border border-[#9cc5ae]/30 bg-[#9cc5ae]/5 p-3">
              <p className="text-xs uppercase tracking-widest text-[#9cc5ae]">Protocolo</p>
              <p className="font-nacelle text-lg font-semibold text-gray-100">{protocolo}</p>
              <p className="mt-1 text-xs text-gray-500">
                Guarda esse código — é o número do seu PARQ no cadastro.
              </p>
              {comprovante && (
                <Link
                  href={`/parq/comprovante/${comprovante}`}
                  className="mt-2 inline-block text-xs text-[#dcb3c0] underline"
                >
                  Ver e salvar o comprovante
                </Link>
              )}
            </div>
          ) : (
            <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-300">
              Suas respostas ficaram registradas, mas a assinatura não pôde ser
              arquivada agora. A equipe EVIVA vai te chamar para confirmar.
            </p>
          )}

          {positivo ? (
            <p className="mt-3 text-sm text-amber-300">
              Uma ou mais respostas pedem atenção — a Lu e a Karla vão falar com você
              antes do primeiro treino. Sem problema nenhum, é só cuidado.
            </p>
          ) : (
            <p className="mt-3 text-sm text-indigo-200/65">
              Tudo certo com o seu PARQ. Agora é com a gente: a Lu e a Karla
              usam essas respostas para montar o seu treino.
            </p>
          )}

          {STUDIO.comunidadeWhatsapp && (
            <>
              <a
                href={STUDIO.comunidadeWhatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-brand mt-5 block w-full text-center"
              >
                Entrar na comunidade da {STUDIO.nome} -&gt;
              </a>
              <p className="mt-2 text-xs text-gray-500">
                É lá que a comunidade conversa no dia a dia.
              </p>
            </>
          )}

          {querAvaliacao && temWhatsapp() && (
            <a
              href={zapAvaliacao}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-brand mt-3 block w-full text-center"
            >
              Falar com a EVIVA sobre a avaliação -&gt;
            </a>
          )}
          {logado && (
            <p className="mt-3 text-center text-[11px] text-gray-600">
              Assinado pela sua conta do Clube.
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const anima = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
  transition: { duration: 0.2 },
} as const;
