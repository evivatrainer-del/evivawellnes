// ANAMNESE EVIVA — fonte única das perguntas e do perfil que sai delas.
//
// A aluna responde ao entrar no Clube; a Lu e a Karla leem o PERFIL (não as 60
// respostas cruas) para montar o treino. Mudar pergunta = mudar AQUI: a tela da
// aluna, a ficha no admin e o cálculo do perfil leem este arquivo.
//
// Desenho (03/12/2026), em 7 blocos, do mais fácil ao mais íntimo:
//   1. Você hoje        — idade, medidas, rotina de trabalho
//   2. Fase da vida     — ciclo, gestação/pós-parto, transição/menopausa, sintomas
//   3. Saúde            — condições, dores (onde e quanto), assoalho pélvico
//   4. Movimento        — o que faz, frequência, experiência com força
//   5. O que seu corpo faz hoje — testes de capacidade (sim/não, sem cronômetro)
//   6. Rotina e recuperação — sono, estresse, energia, alimentação, água
//   7. Mente e objetivo — relação com o corpo, motivação, o que atrapalha,
//                         objetivo, tempo, lugar e equipamento
//
// O PARQ (7 perguntas de prontidão, com assinatura) continua separado: ele é
// documento assinado; isto aqui é conversa de treino.
//
// Nada aqui é diagnóstico. O perfil ORIENTA a coach; alerta de saúde manda
// conversar antes de intensificar, nunca decide sozinho.

export type Opcao = { v: string; r: string };

export type Pergunta = {
  id: string;
  texto: string;
  ajuda?: string;
  tipo: "unica" | "multipla" | "escala" | "numero" | "texto" | "data";
  opcoes?: Opcao[];
  // escala 1..5: rótulos das pontas
  pontas?: [string, string];
  unidade?: string;
  min?: number;
  max?: number;
  opcional?: boolean;
  // só aparece quando outra resposta bate
  mostrarSe?: (r: Respostas) => boolean;
};

export type Bloco = { id: string; titulo: string; intro: string; perguntas: Pergunta[] };

export type Respostas = Record<string, string | string[] | number | undefined>;

const op = (...xs: [string, string][]): Opcao[] => xs.map(([v, r]) => ({ v, r }));
const tem = (r: Respostas, id: string, v: string) => {
  const x = r[id];
  return Array.isArray(x) ? x.includes(v) : x === v;
};

export const BLOCOS: Bloco[] = [
  {
    id: "voce",
    titulo: "Você hoje",
    intro: "Começando pelo básico. Leva uns 8 minutos no total, e você pode parar e voltar depois.",
    perguntas: [
      { id: "nascimento", texto: "Sua data de nascimento", tipo: "data" },
      { id: "altura", texto: "Sua altura", tipo: "numero", unidade: "cm", min: 120, max: 220 },
      {
        id: "peso",
        texto: "Seu peso aproximado",
        ajuda: "Opcional. Serve só para acompanhar a evolução, se você quiser.",
        tipo: "numero",
        unidade: "kg",
        min: 30,
        max: 250,
        opcional: true,
      },
      {
        id: "rotina_trabalho",
        texto: "Como é o seu dia a dia de trabalho?",
        tipo: "unica",
        opcoes: op(
          ["sentada", "Passo a maior parte do tempo sentada"],
          ["misto", "Alterno entre sentada e em pé"],
          ["em_pe", "Passo muito tempo em pé ou andando"],
          ["fisico", "Meu trabalho exige esforço físico"],
        ),
      },
      {
        id: "cuidadora",
        texto: "Você cuida de alguém no dia a dia?",
        ajuda: "Filhos pequenos, pais, outra pessoa. Muda o quanto de tempo e energia sobra.",
        tipo: "unica",
        opcoes: op(["nao", "Não"], ["filhos", "Sim, filhos"], ["outros", "Sim, outra pessoa"], ["ambos", "Filhos e outra pessoa"]),
      },
    ],
  },
  {
    id: "fase",
    titulo: "Fase da vida",
    intro: "Os hormônios mudam a forma como o corpo responde ao treino. Saber a sua fase deixa o treino mais inteligente.",
    perguntas: [
      {
        id: "fase_hormonal",
        texto: "Qual dessas descreve melhor o seu momento?",
        tipo: "unica",
        opcoes: op(
          ["regular", "Menstruo com regularidade"],
          ["irregular", "Meu ciclo anda irregular (atrasos, falhas, mudou de padrão)"],
          ["gestante", "Estou grávida"],
          ["pos_parto", "Tive bebê nos últimos 12 meses"],
          ["sem_menstruar", "Não menstruo há 12 meses ou mais"],
          ["contraceptivo", "Não menstruo por causa de contraceptivo, DIU ou cirurgia"],
          ["nao_sei", "Não sei dizer"],
        ),
      },
      {
        id: "semanas_gestacao",
        texto: "De quantas semanas você está?",
        tipo: "numero",
        unidade: "semanas",
        min: 1,
        max: 42,
        mostrarSe: (r) => r.fase_hormonal === "gestante",
      },
      {
        id: "meses_pos_parto",
        texto: "Há quantos meses foi o parto?",
        tipo: "numero",
        unidade: "meses",
        min: 0,
        max: 12,
        mostrarSe: (r) => r.fase_hormonal === "pos_parto",
      },
      {
        id: "tipo_parto",
        texto: "Como foi o parto?",
        tipo: "unica",
        opcoes: op(["normal", "Normal"], ["cesarea", "Cesárea"]),
        mostrarSe: (r) => r.fase_hormonal === "pos_parto",
      },
      {
        id: "hormonios",
        texto: "Você usa algum hormônio hoje?",
        tipo: "multipla",
        opcoes: op(
          ["nenhum", "Nenhum"],
          ["anticoncepcional", "Anticoncepcional ou DIU hormonal"],
          ["reposicao", "Reposição hormonal (TRH)"],
          ["tireoide", "Hormônio da tireoide"],
          ["outro", "Outro"],
        ),
      },
      {
        id: "sintomas",
        texto: "Você sente alguma dessas coisas com frequência?",
        ajuda: "Marque quantas quiser. São sinais comuns de transição hormonal, e o treino certo ajuda em vários.",
        tipo: "multipla",
        opcoes: op(
          ["nenhum", "Nenhuma delas"],
          ["calores", "Ondas de calor ou suor noturno"],
          ["sono", "Dificuldade para dormir ou acordo de madrugada"],
          ["humor", "Mudanças de humor, irritação ou choro fácil"],
          ["articulacoes", "Dores nas articulações"],
          ["cansaco", "Cansaço que não passa"],
          ["peso_abdomen", "Ganho de peso na barriga sem mudar nada"],
          ["libido", "Queda da libido"],
          ["memoria", "Esquecimento ou dificuldade de concentração"],
          ["tpm", "TPM forte ou cólicas que atrapalham a rotina"],
        ),
        mostrarSe: (r) => r.fase_hormonal !== "gestante",
      },
    ],
  },
  {
    id: "saude",
    titulo: "Saúde",
    intro: "Para gente cuidar de você com segurança. Tudo isso fica só com a Lu e a Karla.",
    perguntas: [
      {
        id: "condicoes",
        texto: "Você tem (ou já teve) alguma dessas condições?",
        tipo: "multipla",
        opcoes: op(
          ["nenhuma", "Nenhuma"],
          ["pressao", "Pressão alta"],
          ["diabetes", "Diabetes ou pré-diabetes"],
          ["tireoide", "Problema de tireoide"],
          ["osteopenia", "Osteopenia ou osteoporose"],
          ["colesterol", "Colesterol ou triglicérides altos"],
          ["coracao", "Algo no coração"],
          ["respiratoria", "Asma ou problema respiratório"],
          ["endometriose", "Endometriose, mioma ou SOP (ovário policístico)"],
          ["ansiedade", "Ansiedade ou depressão diagnosticada"],
          ["outra", "Outra"],
        ),
      },
      {
        id: "condicoes_detalhe",
        texto: "Quer contar mais sobre isso? Remédios que usa, cirurgias recentes…",
        tipo: "texto",
        opcional: true,
        mostrarSe: (r) => Array.isArray(r.condicoes) && r.condicoes.some((c) => c !== "nenhuma"),
      },
      {
        id: "dores",
        texto: "Sente dor ou incômodo em alguma região hoje?",
        tipo: "multipla",
        opcoes: op(
          ["nenhuma", "Nenhuma"],
          ["lombar", "Lombar (parte baixa das costas)"],
          ["cervical", "Pescoço ou parte alta das costas"],
          ["ombro", "Ombro"],
          ["cotovelo_punho", "Cotovelo ou punho"],
          ["quadril", "Quadril"],
          ["joelho", "Joelho"],
          ["tornozelo_pe", "Tornozelo ou pé"],
        ),
      },
      {
        id: "dor_intensidade",
        texto: "No dia a dia, quanto essa dor incomoda?",
        tipo: "escala",
        pontas: ["Quase nada", "Muito, atrapalha a rotina"],
        mostrarSe: (r) => Array.isArray(r.dores) && r.dores.some((d) => d !== "nenhuma"),
      },
      {
        id: "lesao_anterior",
        texto: "Já teve alguma lesão, cirurgia ou fratura que ainda pede cuidado?",
        tipo: "texto",
        opcional: true,
      },
      {
        id: "assoalho",
        texto: "Ao tossir, pular, correr ou levantar peso, você tem escape de urina ou sensação de peso na região íntima?",
        ajuda: "É muito comum e quase ninguém fala. Dá para treinar sem piorar, e às vezes até melhorar.",
        tipo: "unica",
        opcoes: op(["nao", "Não"], ["as_vezes", "Às vezes"], ["frequente", "Com frequência"], ["prefiro_nao", "Prefiro não responder"]),
      },
    ],
  },
  {
    id: "movimento",
    titulo: "Movimento",
    intro: "Agora o seu histórico de treino. Sem julgamento: ponto de partida é só ponto de partida.",
    perguntas: [
      {
        id: "nivel_atual",
        texto: "Como você se descreve hoje?",
        tipo: "unica",
        opcoes: op(
          ["sedentaria", "Parada: não faço atividade física há mais de 3 meses"],
          ["pouco", "Pouco ativa: me mexo de vez em quando, sem rotina"],
          ["ativa", "Ativa: treino 2 a 3 vezes por semana"],
          ["muito", "Muito ativa: treino 4 ou mais vezes por semana"],
          ["atleta", "Competidora: treino para provas ou competições"],
        ),
      },
      {
        id: "atividades",
        texto: "O que você pratica (ou praticou nos últimos 6 meses)?",
        tipo: "multipla",
        opcoes: op(
          ["nada", "Nada no momento"],
          ["musculacao", "Musculação"],
          ["cross", "Cross training / funcional"],
          ["hyrox", "HYROX"],
          ["corrida", "Corrida"],
          ["caminhada", "Caminhada"],
          ["bike", "Bike / mountain bike"],
          ["pilates_yoga", "Pilates ou yoga"],
          ["danca", "Dança"],
          ["natacao", "Natação"],
          ["outro", "Outro"],
        ),
      },
      {
        id: "experiencia_forca",
        texto: "Qual a sua experiência com treino de força (pesos, musculação)?",
        tipo: "unica",
        opcoes: op(
          ["nunca", "Nunca fiz"],
          ["pouca", "Já fiz, mas parei (ou faço há menos de 6 meses)"],
          ["media", "Faço há 6 meses a 2 anos"],
          ["muita", "Faço há mais de 2 anos e conheço bem os movimentos"],
        ),
      },
      {
        id: "corrida_atual",
        texto: "Quanto você corre hoje, sem parar?",
        tipo: "unica",
        opcoes: op(
          ["nao_corro", "Não corro"],
          ["ate_10", "Até 10 minutos"],
          ["ate_5k", "Uns 5 km"],
          ["ate_10k", "Uns 10 km"],
          ["mais", "Mais de 10 km"],
        ),
      },
      {
        id: "provas",
        texto: "Já fez alguma prova ou competição? Qual a sua maior conquista no esporte?",
        tipo: "texto",
        opcional: true,
        mostrarSe: (r) => r.nivel_atual === "muito" || r.nivel_atual === "atleta" || r.nivel_atual === "ativa",
      },
    ],
  },
  {
    id: "capacidades",
    titulo: "O que seu corpo faz hoje",
    intro: "Responda pelo que você sabe ou teste agora mesmo, com calma. Não precisa forçar: se der dúvida, marque “não”.",
    perguntas: [
      {
        id: "cap_chao",
        texto: "Você senta no chão e levanta sem apoiar as mãos?",
        tipo: "unica",
        opcoes: op(["sim", "Sim, tranquilo"], ["apoio", "Só com apoio de uma mão ou joelho"], ["nao", "Não consigo"]),
      },
      {
        id: "cap_agacha",
        texto: "Você agacha até embaixo, com os calcanhares no chão, e sobe sem dor?",
        tipo: "unica",
        opcoes: op(["sim", "Sim"], ["parcial", "Até a metade, ou tiro o calcanhar"], ["nao", "Não, ou dói"]),
      },
      {
        id: "cap_flexao",
        texto: "Quantas flexões de braço você faz (pode ser com os joelhos no chão)?",
        tipo: "unica",
        opcoes: op(["0", "Nenhuma"], ["1_5", "1 a 5"], ["6_15", "6 a 15"], ["16", "Mais de 15"]),
      },
      {
        id: "cap_equilibrio",
        texto: "Você fica 30 segundos num pé só, sem se apoiar?",
        tipo: "unica",
        opcoes: op(["sim", "Sim, nos dois lados"], ["um_lado", "Só de um lado"], ["nao", "Não"]),
      },
      {
        id: "cap_alcance",
        texto: "Com as pernas esticadas, você encosta as mãos nos pés?",
        tipo: "unica",
        opcoes: op(["sim", "Sim"], ["canela", "Chego na canela"], ["joelho", "Só até o joelho"]),
      },
      {
        id: "cap_bracos",
        texto: "Você levanta os dois braços esticados acima da cabeça, colados nas orelhas, sem arquear as costas?",
        tipo: "unica",
        opcoes: op(["sim", "Sim"], ["quase", "Quase, falta um pouco"], ["nao", "Não, ou dói o ombro"]),
      },
      {
        id: "cap_escada",
        texto: "Subir 3 andares de escada te deixa…",
        tipo: "unica",
        opcoes: op(["tranquila", "Tranquila"], ["ofegante", "Ofegante, mas consigo"], ["evito", "Muito cansada, evito"]),
      },
    ],
  },
  {
    id: "rotina",
    titulo: "Rotina e recuperação",
    intro: "Treino é só uma parte. O que acontece fora dele decide quanto você evolui.",
    perguntas: [
      {
        id: "sono_horas",
        texto: "Quantas horas você dorme por noite, em média?",
        tipo: "unica",
        opcoes: op(["menos5", "Menos de 5"], ["5_6", "5 a 6"], ["7_8", "7 a 8"], ["mais8", "Mais de 8"]),
      },
      { id: "sono_qualidade", texto: "E a qualidade desse sono?", tipo: "escala", pontas: ["Acordo exausta", "Acordo renovada"] },
      { id: "estresse", texto: "Como está o seu nível de estresse?", tipo: "escala", pontas: ["Tranquilo", "Altíssimo"] },
      { id: "energia", texto: "Como está a sua energia ao longo do dia?", tipo: "escala", pontas: ["Sempre cansada", "Cheia de energia"] },
      { id: "alimentacao", texto: "Como você avalia a sua alimentação hoje?", tipo: "escala", pontas: ["Bem bagunçada", "Muito equilibrada"] },
      {
        id: "proteina",
        texto: "Você come uma fonte de proteína (carne, ovo, peixe, frango, leguminosas, laticínios) na maioria das refeições?",
        tipo: "unica",
        opcoes: op(["sim", "Sim"], ["as_vezes", "Às vezes"], ["nao", "Raramente"]),
      },
      {
        id: "agua",
        texto: "Quanta água você bebe por dia?",
        tipo: "unica",
        opcoes: op(["pouco", "Menos de 1 litro"], ["1_2", "1 a 2 litros"], ["mais2", "Mais de 2 litros"]),
      },
      {
        id: "acompanhamento",
        texto: "Faz acompanhamento com algum desses profissionais?",
        tipo: "multipla",
        opcoes: op(["nenhum", "Nenhum"], ["nutri", "Nutricionista"], ["medico", "Médico(a) / ginecologista"], ["fisio", "Fisioterapeuta"], ["psico", "Psicólogo(a)"]),
      },
    ],
  },
  {
    id: "mente",
    titulo: "Mente e objetivo",
    intro: "Por último, o que mais importa: o que você quer e o que costuma te tirar do caminho.",
    perguntas: [
      { id: "relacao_corpo", texto: "Como você se sente em relação ao seu corpo hoje?", tipo: "escala", pontas: ["Bem difícil", "Em paz com ele"] },
      { id: "confianca", texto: "Quanto você confia que consegue manter uma rotina de treino?", tipo: "escala", pontas: ["Quase nada", "Muito"] },
      { id: "emocional", texto: "E o seu emocional nas últimas semanas?", tipo: "escala", pontas: ["Bem abalado", "Muito bem"] },
      {
        id: "barreiras",
        texto: "O que mais atrapalhou você de treinar com constância até hoje?",
        tipo: "multipla",
        opcoes: op(
          ["tempo", "Falta de tempo"],
          ["cansaco", "Cansaço"],
          ["motivacao", "Motivação que vai e volta"],
          ["nao_saber", "Não saber o que fazer"],
          ["dor", "Dor ou lesão"],
          ["vergonha", "Vergonha ou insegurança"],
          ["sozinha", "Treinar sozinha"],
          ["familia", "Rotina da casa e da família"],
          ["resultado", "Não ver resultado"],
        ),
      },
      {
        id: "objetivo",
        texto: "Qual o seu objetivo principal?",
        tipo: "unica",
        opcoes: op(
          ["forca", "Ficar mais forte"],
          ["emagrecer", "Emagrecer com saúde"],
          ["condicionamento", "Ter mais fôlego e disposição"],
          ["performance", "Performance (corrida, HYROX, provas)"],
          ["mobilidade", "Mobilidade e menos dor"],
          ["longevidade", "Saúde e longevidade"],
          ["mente", "Cuidar da cabeça, aliviar o estresse"],
        ),
      },
      {
        id: "objetivos_extra",
        texto: "E o que mais você quer conquistar?",
        tipo: "multipla",
        opcional: true,
        opcoes: op(
          ["forca", "Força"],
          ["emagrecer", "Emagrecimento"],
          ["condicionamento", "Fôlego"],
          ["performance", "Performance"],
          ["mobilidade", "Mobilidade"],
          ["longevidade", "Longevidade"],
          ["mente", "Bem-estar mental"],
          ["prova", "Completar uma prova específica"],
        ),
      },
      {
        id: "meta_data",
        texto: "Tem alguma data ou prova em vista? Conte qual.",
        tipo: "texto",
        opcional: true,
      },
      {
        id: "dias_semana",
        texto: "Quantos dias por semana você consegue treinar, de verdade?",
        tipo: "unica",
        opcoes: op(["2", "2 dias"], ["3", "3 dias"], ["4", "4 dias"], ["5", "5 dias"], ["6", "6 ou mais"]),
      },
      {
        id: "tempo_treino",
        texto: "Quanto tempo você tem por treino?",
        tipo: "unica",
        opcoes: op(["20", "Até 20 minutos"], ["30", "Uns 30 minutos"], ["45", "Uns 45 minutos"], ["60", "1 hora ou mais"]),
      },
      {
        id: "local",
        texto: "Onde você vai treinar?",
        tipo: "multipla",
        opcoes: op(
          ["academia", "Academia completa"],
          ["box", "Box / estúdio de cross"],
          ["casa_equip", "Em casa, com alguns equipamentos"],
          ["casa_sem", "Em casa, sem equipamento"],
          ["ar_livre", "Ao ar livre (parque, rua, trilha)"],
        ),
      },
      {
        id: "equipamentos",
        texto: "Quais equipamentos você tem à mão?",
        tipo: "multipla",
        mostrarSe: (r) => tem(r, "local", "casa_equip"),
        opcoes: op(
          ["halteres", "Halteres"],
          ["kettlebell", "Kettlebell"],
          ["elasticos", "Elásticos / minibands"],
          ["barra_anilha", "Barra e anilhas"],
          ["esteira_bike", "Esteira ou bike"],
          ["step_banco", "Step ou banco"],
          ["tapete", "Tapete"],
        ),
      },
      {
        id: "interesses",
        texto: "O que você tem vontade de treinar na EVIVA?",
        tipo: "multipla",
        opcoes: op(
          ["forca", "Força / musculação"],
          ["corrida", "Corrida"],
          ["hibrido", "Treino híbrido / HYROX"],
          ["mobilidade", "Mobilidade"],
          ["flow", "Flow"],
          ["meditacao", "Meditação e respiração"],
        ),
      },
      {
        id: "acompanhamento_estilo",
        texto: "Como você prefere ser acompanhada?",
        tipo: "unica",
        opcoes: op(
          ["acolhimento", "Com acolhimento: me lembrem com carinho"],
          ["equilibrio", "Equilíbrio: incentivo e um pouco de cobrança"],
          ["cobranca", "Com cobrança: podem pegar no meu pé"],
        ),
      },
      {
        id: "recado",
        texto: "Quer contar mais alguma coisa para Lu e a Karla?",
        tipo: "texto",
        opcional: true,
      },
    ],
  },
];

export const TODAS = BLOCOS.flatMap((b) => b.perguntas);

export function visiveis(bloco: Bloco, r: Respostas): Pergunta[] {
  return bloco.perguntas.filter((p) => !p.mostrarSe || p.mostrarSe(r));
}

export function respondida(p: Pergunta, v: Respostas[string]): boolean {
  if (v === undefined || v === null || v === "") return false;
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

export function faltando(bloco: Bloco, r: Respostas): Pergunta[] {
  return visiveis(bloco, r).filter((p) => !p.opcional && !respondida(p, r[p.id]));
}

// "Nenhum/nenhuma/nada" é exclusivo nas múltiplas: marcar ele limpa o resto,
// e marcar outra coisa tira ele.
export const EXCLUSIVAS = new Set(["nenhum", "nenhuma", "nada"]);

export function rotuloDe(p: Pergunta, v: string): string {
  return p.opcoes?.find((o) => o.v === v)?.r ?? v;
}

// ------------------------------------------------------------------ perfil --
// O que a coach lê. Nomes alinhados com o jardim da aluna: o NÍVEL é o
// estágio da planta (Semente → Broto → Flor → Árvore).

export type Nivel = "semente" | "broto" | "flor" | "arvore";

export const NIVEIS: Record<Nivel, { nome: string; descricao: string }> = {
  semente: { nome: "Semente", descricao: "Recomeçando do zero: construir hábito, mobilidade e confiança antes de carga." },
  broto: { nome: "Broto", descricao: "Já se mexe, sem base sólida: técnica, força básica e fôlego, progressão gradual." },
  flor: { nome: "Flor", descricao: "Treina com regularidade: progressão de carga, híbrido e metas de performance." },
  arvore: { nome: "Árvore", descricao: "Base forte e experiente: periodização, provas e alta intensidade." },
};

export type FaseVida = "fertil" | "transicao" | "menopausa" | "gestacao" | "pos_parto" | "indefinida";

export const FASES: Record<FaseVida, string> = {
  fertil: "Fase fértil (ciclo regular)",
  transicao: "Transição (perimenopausa provável)",
  menopausa: "Menopausa / pós-menopausa",
  gestacao: "Gestação",
  pos_parto: "Pós-parto",
  indefinida: "A conversar",
};

export type Perfil = {
  idade: number | null;
  nivel: Nivel;
  pontosNivel: number; // 0..100, só para ordenar
  fase: FaseVida;
  mobilidade: "restrita" | "funcional" | "livre";
  recuperacao: "baixa" | "media" | "boa";
  mente: "recomecando" | "construindo" | "confiante";
  alertas: string[];
  objetivo: string;
  disponibilidade: string;
};

const num = (v: unknown) => (typeof v === "number" ? v : Number(v));
const pts = (v: unknown, tabela: Record<string, number>) => tabela[String(v)] ?? 0;

export function idadeDe(nascimento: unknown, hoje = new Date()): number | null {
  if (typeof nascimento !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(nascimento)) return null;
  const [a, m, d] = nascimento.split("-").map(Number);
  let anos = hoje.getFullYear() - a;
  if (hoje.getMonth() + 1 < m || (hoje.getMonth() + 1 === m && hoje.getDate() < d)) anos--;
  return anos;
}

export function calcularPerfil(r: Respostas, hoje = new Date()): Perfil {
  const idade = idadeDe(r.nascimento, hoje);

  // NÍVEL: histórico (até 45) + capacidades (até 55)
  const historico =
    pts(r.nivel_atual, { sedentaria: 0, pouco: 8, ativa: 20, muito: 32, atleta: 45 }) * 0.6 +
    pts(r.experiencia_forca, { nunca: 0, pouca: 8, media: 20, muita: 30 }) * 0.6;
  const capacidades =
    pts(r.cap_chao, { nao: 0, apoio: 4, sim: 8 }) +
    pts(r.cap_agacha, { nao: 0, parcial: 4, sim: 8 }) +
    pts(r.cap_flexao, { "0": 0, "1_5": 4, "6_15": 8, "16": 10 }) +
    pts(r.cap_equilibrio, { nao: 0, um_lado: 3, sim: 6 }) +
    pts(r.cap_alcance, { joelho: 0, canela: 3, sim: 6 }) +
    pts(r.cap_bracos, { nao: 0, quase: 3, sim: 6 }) +
    pts(r.cap_escada, { evito: 0, ofegante: 5, tranquila: 11 });
  const pontosNivel = Math.round(Math.min(100, historico + capacidades));
  const nivel: Nivel = pontosNivel < 25 ? "semente" : pontosNivel < 50 ? "broto" : pontosNivel < 75 ? "flor" : "arvore";

  // FASE DA VIDA
  const sintomas = Array.isArray(r.sintomas) ? r.sintomas.filter((s) => s !== "nenhum") : [];
  const sinaisTransicao = sintomas.filter((s) => ["calores", "sono", "humor", "articulacoes", "peso_abdomen", "memoria"].includes(s)).length;
  let fase: FaseVida = "indefinida";
  if (r.fase_hormonal === "gestante") fase = "gestacao";
  else if (r.fase_hormonal === "pos_parto") fase = "pos_parto";
  else if (r.fase_hormonal === "sem_menstruar") fase = "menopausa";
  else if (r.fase_hormonal === "irregular") fase = (idade ?? 0) >= 38 ? "transicao" : "indefinida";
  else if (r.fase_hormonal === "regular") fase = (idade ?? 0) >= 40 && sinaisTransicao >= 2 ? "transicao" : "fertil";
  else if ((idade ?? 0) >= 40 && sinaisTransicao >= 2) fase = "transicao";

  // MOBILIDADE
  const mob =
    pts(r.cap_agacha, { nao: 0, parcial: 1, sim: 2 }) +
    pts(r.cap_alcance, { joelho: 0, canela: 1, sim: 2 }) +
    pts(r.cap_bracos, { nao: 0, quase: 1, sim: 2 }) +
    pts(r.cap_chao, { nao: 0, apoio: 1, sim: 2 });
  const mobilidade = mob <= 3 ? "restrita" : mob <= 6 ? "funcional" : "livre";

  // RECUPERAÇÃO (sono, estresse invertido, energia)
  const rec =
    pts(r.sono_horas, { menos5: 0, "5_6": 1, "7_8": 2, mais8: 2 }) +
    (num(r.sono_qualidade) || 3) +
    (6 - (num(r.estresse) || 3)) +
    (num(r.energia) || 3);
  const recuperacao = rec <= 7 ? "baixa" : rec <= 11 ? "media" : "boa";

  // MENTE
  const m = (num(r.relacao_corpo) || 3) + (num(r.confianca) || 3) + (num(r.emocional) || 3);
  const mente = m <= 7 ? "recomecando" : m <= 11 ? "construindo" : "confiante";

  // ALERTAS — conversar antes de intensificar
  const alertas: string[] = [];
  const cond = Array.isArray(r.condicoes) ? r.condicoes : [];
  if (cond.includes("coracao")) alertas.push("Condição cardíaca: liberação médica antes de intensidade.");
  if (cond.includes("pressao")) alertas.push("Pressão alta: evitar apneia e esforço máximo sem controle.");
  if (cond.includes("osteopenia")) alertas.push("Osteopenia/osteoporose: força com progressão, cuidado com impacto e flexão de coluna carregada.");
  if (cond.includes("diabetes")) alertas.push("Diabetes: atenção a hipoglicemia em treino em jejum.");
  if (r.fase_hormonal === "gestante") alertas.push(`Gestante (${r.semanas_gestacao ?? "?"} semanas): liberação do obstetra e adaptação total.`);
  if (r.fase_hormonal === "pos_parto")
    alertas.push(`Pós-parto há ${r.meses_pos_parto ?? "?"} meses (${r.tipo_parto === "cesarea" ? "cesárea" : "normal"}): checar diástase e assoalho pélvico antes de impacto.`);
  if (r.assoalho === "as_vezes" || r.assoalho === "frequente")
    alertas.push("Escape de urina / peso pélvico: reduzir impacto e incluir assoalho pélvico; sugerir fisio pélvica.");
  const dores = Array.isArray(r.dores) ? r.dores.filter((d) => d !== "nenhuma") : [];
  if (dores.length && (num(r.dor_intensidade) || 0) >= 4)
    alertas.push(`Dor relevante (${dores.join(", ")}): adaptar exercícios da região.`);
  if (num(r.emocional) === 1) alertas.push("Emocional muito abalado: acolher primeiro; sugerir apoio profissional se fizer sentido.");
  if (recuperacao === "baixa") alertas.push("Recuperação baixa (sono/estresse): volume moderado, priorizar regularidade.");

  const objetivo = rotuloDe(TODAS.find((p) => p.id === "objetivo")!, String(r.objetivo ?? ""));
  const disponibilidade = `${r.dias_semana ?? "?"} dias/semana · ${r.tempo_treino ?? "?"} min`;

  return { idade, nivel, pontosNivel, fase, mobilidade, recuperacao, mente, alertas, objetivo, disponibilidade };
}

export const ROTULO_MOBILIDADE = { restrita: "Restrita", funcional: "Funcional", livre: "Livre" } as const;
export const ROTULO_RECUPERACAO = { baixa: "Baixa", media: "Média", boa: "Boa" } as const;
export const ROTULO_MENTE = { recomecando: "Recomeçando", construindo: "Em construção", confiante: "Confiante" } as const;
