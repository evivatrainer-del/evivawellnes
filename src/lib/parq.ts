// Definição do documento de PARQ — fonte única das perguntas e do texto que o
// atleta assina. Isomórfico de propósito: o formulário (cliente) mostra
// exatamente o texto que o servidor grava e que o comprovante reimprime, e o
// hash é calculado sobre a string canônica daqui.
//
// Mudou pergunta ou texto da declaração? Sobe a PARQ_VERSAO. Os registros
// antigos guardam a versão e o texto integral que foi assinado, então nunca
// ficam órfãos de uma mudança.

import { dataBr, mascaraCpf } from "./pessoa";
import { STUDIO, confirmado } from "@/lib/config";

export const PARQ_VERSAO = "parq-2026-07-1";

// PARQ (Physical Activity Readiness Questionnaire) — as 7 perguntas padrão
// da indústria fitness, aplicadas antes de liberar o treino sem restrição.
// "Sim" em qualquer uma = orientar a procurar o coach/médico antes de seguir.
export const PERGUNTAS_PARQ: { chave: string; texto: string; rotulo: string }[] = [
  {
    chave: "coracao",
    rotulo: "Problema de coração",
    texto:
      "Algum médico já disse que você tem problema de coração e que só deveria fazer atividade física supervisionado por um profissional de saúde?",
  },
  {
    chave: "dor_peito_atividade",
    rotulo: "Dor no peito (durante atividade)",
    texto: "Você sente dor no peito quando pratica atividade física?",
  },
  {
    chave: "dor_peito_recente",
    rotulo: "Dor no peito (último mês, em repouso)",
    texto: "No último mês, você sentiu dor no peito mesmo sem praticar atividade física?",
  },
  {
    chave: "tontura",
    rotulo: "Tontura/desmaio",
    texto: "Você perde o equilíbrio por causa de tontura, ou já perdeu a consciência alguma vez?",
  },
  {
    chave: "osso_articulacao",
    rotulo: "Problema ósseo/articular",
    texto:
      "Você tem algum problema ósseo ou articular que poderia piorar com uma mudança na atividade física?",
  },
  {
    chave: "remedio_pressao",
    rotulo: "Remédio de pressão/coração",
    texto: "Algum médico já receitou remédio para pressão arterial ou problema do coração?",
  },
  {
    chave: "outra_razao",
    rotulo: "Outra razão",
    texto: "Você conhece alguma outra razão pela qual não deveria praticar atividade física?",
  },
];

export type RespostasParq = Record<string, boolean>;

export function ehParqPositivo(respostas: RespostasParq) {
  return PERGUNTAS_PARQ.some((p) => respostas[p.chave]);
}

export function respostasPositivas(respostas: RespostasParq) {
  return PERGUNTAS_PARQ.filter((p) => respostas[p.chave]).map((p) => p.rotulo);
}

export type Responsavel = { nome: string; cpf: string; parentesco: string };

export type Signatario = {
  nome: string;
  cpf: string;
  nascimento: string;
  telefone: string;
  matricula: string;
  // Menor de 18: quem assina é o responsável legal, não o atleta.
  responsavel: Responsavel | null;
};

/*
  Cabeçalho do documento que é assinado. Sai do config porque o texto
  canônico é o que entra no hash SHA-256 da assinatura — dado de negócio
  escrito duas vezes vira dois documentos diferentes com o mesmo nome.
*/
const CABECALHO = [
  "DECLARAÇÃO DE PRONTIDÃO PARA ATIVIDADE FÍSICA (PARQ)",
  [STUDIO.nome, confirmado(STUDIO.cidade) ? STUDIO.cidade : null]
    .filter(Boolean)
    .join(" — "),
].join("\n");

// O texto integral do que está sendo assinado. Vai para tela antes do aceite,
// para o banco junto com a assinatura e para o comprovante — sempre o mesmo texto.
export function declaracaoParq(s: Signatario, respostas: RespostasParq): string {
  const positivo = ehParqPositivo(respostas);
  const atleta = `${s.nome}, nascida em ${dataBr(s.nascimento)}`;

  const abertura = s.responsavel
    ? `Eu, ${s.responsavel.nome}, CPF ${mascaraCpf(s.responsavel.cpf)}, na qualidade de ${s.responsavel.parentesco} e responsável legal por ${atleta}, respondi este questionário em nome do atleta e declaro que:`
    : `Eu, ${atleta}, CPF ${mascaraCpf(s.cpf)}, declaro que:`;

  const quem = s.responsavel ? "a aluna" : "eu";

  const itens = [
    `Respondi às 7 perguntas acima com verdade, por conta própria, sem omitir nenhuma condição de saúde que eu conheça.`,
    `Estou ciente de que atividade física envolve esforço e risco inerente, e que ${quem} deve interromper o treino na hora e avisar a equipe da EVIVA ao sentir dor no peito, falta de ar fora do normal, tontura ou qualquer sintoma incomum.`,
    s.responsavel
      ? "Me comprometo a avisar a EVIVA se qualquer uma das respostas dela mudar."
      : "Me comprometo a avisar a EVIVA se qualquer uma das minhas respostas mudar.",
  ];

  if (positivo) {
    itens.push(
      `Respondi SIM a uma ou mais perguntas e estou ciente de que ${quem} deve passar por avaliação médica antes de iniciar ou intensificar o treino, e que a equipe da EVIVA vai conversar comigo antes do próximo treino.`
    );
  }

  itens.push(
    `Aceito assinar este documento por meio eletrônico, na forma da Lei 14.063/2020, e reconheço que o registro deste ato (data, hora, endereço IP, dispositivo e código de protocolo) comprova a assinatura.`
  );

  const corpo = itens.map((t, i) => `${i + 1}. ${t}`).join("\n\n");
  return `${CABECALHO}\n\n${abertura}\n\n${corpo}`;
}

// String canônica que vai para o hash SHA-256. Cobre o QUE foi assinado —
// identidade, perguntas com o texto integral, respostas e declaração. A
// trilha do ATO (hora, IP, dispositivo) fica em colunas próprias: o hash
// prova que o conteúdo não mudou, a trilha prova quem assinou e quando.
export function documentoCanonico(
  s: Signatario,
  respostas: RespostasParq,
  extras: { objetivos: string; querAvaliacao: boolean }
): string {
  const linhas = [
    `versao: ${PARQ_VERSAO}`,
    `nome: ${s.nome}`,
    `cpf: ${s.cpf}`,
    `nascimento: ${s.nascimento}`,
    `telefone: ${s.telefone}`,
    `matricula: ${s.matricula}`,
    s.responsavel
      ? `responsavel: ${s.responsavel.nome} | ${s.responsavel.cpf} | ${s.responsavel.parentesco}`
      : "responsavel: -",
    ...PERGUNTAS_PARQ.map((p) => `${p.chave}: ${respostas[p.chave] ? "sim" : "nao"} | ${p.texto}`),
    `objetivos: ${extras.objetivos}`,
    `quer_avaliacao: ${extras.querAvaliacao ? "sim" : "nao"}`,
    "declaracao:",
    declaracaoParq(s, respostas),
  ];
  return linhas.join("\n");
}

export const NIVEL_PROVA = {
  clube: "Conta do Clube",
  declarado: "CPF declarado",
  legado: "Sem assinatura",
} as const;

export type NivelProva = keyof typeof NIVEL_PROVA;
