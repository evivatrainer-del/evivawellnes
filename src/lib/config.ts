// Dados da EVIVA Wellness.
//
// Campo vazio = dado que as fundadoras ainda não confirmaram. Nada vazio vai
// para o ar: o rodapé, o JSON-LD e os botões de WhatsApp escondem o que não
// existe em vez de publicar um contato inventado.
//
// A EVIVA é plataforma ONLINE: não tem endereço de atendimento nem grade de
// horários. Por isso não existe lib/grade.ts neste site.

export const STUDIO = {
  nome: "EVIVA",
  nomeCompleto: "EVIVA Wellness",
  cidade: "",
  regiao: "",
  endereco: "",
  whatsapp: "", // só dígitos, com 55 + DDD — vazio esconde os botões de WhatsApp
  email: "evivatrainer@gmail.com",
  instagram: "evivawellness", // sem o @
  url: "https://www.evivawellness.com.br",
  comunidadeWhatsapp: "", // link do grupo — vazio = o convite não aparece
};

export const confirmado = (v: string) => v !== "" && v !== "PENDENTE";

export const temWhatsapp = () => confirmado(STUDIO.whatsapp);

export const whatsappLink = (msg: string) =>
  temWhatsapp()
    ? `https://wa.me/${STUDIO.whatsapp}?text=${encodeURIComponent(msg)}`
    : "#";

// Direct do Instagram: o canal que existe enquanto não há WhatsApp oficial.
export const instagramLink = `https://www.instagram.com/${STUDIO.instagram}`;

// GA4 da conta Google DO CLIENTE (NEXT_PUBLIC_GA4_ID na Netlify). Vazio =
// analytics desligado, e a /privacidade deixa de citar o Google Analytics.
export const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID ?? "";

// Emails com acesso ao Admin do Clube (leads, alunas, treinos, blog).
export const ADMIN_EMAILS = [
  "evivatrainer@gmail.com",
  "lu.tulasi@gmail.com", // Luciane Araujo
  "karla.maf.representante@gmail.com", // Karla Ramos
  "brunohadleyguedes@gmail.com",
];

// Colunas do kanban de interessadas. A ordem aqui é a ordem na tela.
// Os slugs vêm do padrão do CRM (o módulo conhece "veio"/"faltou" para
// reagendar); o que é da EVIVA são os títulos: aqui a etapa é a conversa de
// avaliação online, não uma aula no box.
export const STATUS_LEAD = [
  { status: "novo", titulo: "Nova" },
  { status: "em_contato", titulo: "Em contato" },
  { status: "confirmado", titulo: "Avaliação marcada" },
  { status: "veio", titulo: "Fez avaliação" },
  { status: "faltou", titulo: "Não compareceu" },
  { status: "em_negociacao", titulo: "Em negociação" },
  { status: "matriculou", titulo: "Assinou" },
  { status: "perdido", titulo: "Não seguiu" },
] as const;

// Pontuação do Clube. "treinoNoStudio" = treino da plataforma EVIVA (o do
// dia, postado pelas coaches); "treinoFora" = movimento livre (corrida,
// bike, trilha, caminhada). Os nomes das chaves ficam por compatibilidade com
// o banco (checkins.tipo = 'studio' | 'fora').
export const PONTOS = {
  treinoNoStudio: 15,
  treinoFora: 10,
};
