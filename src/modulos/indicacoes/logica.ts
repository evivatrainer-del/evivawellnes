// MÓDULO COMPARTILHADO (academia-modulos/indicacoes). Não editar dentro do
// site: a cópia é sobrescrita a cada atualização. Mudança vai no repositório
// central e desce para todas as academias que têm o módulo ligado.
//
// Indique uma amiga e ganhe (pedido do Bruno, 11/11/2026). Regras puras, sem
// marca nenhuma (o nome da academia chega pela ponte do site):
// validação dos amigos, mensagem pronta para o WhatsApp da amiga, conta de
// presentes e config do admin. O fluxo: aluno preenche (nome, WhatsApp,
// "fale sobre essa amiga") → cada amigo vira lead no CRM → aluno AVISA cada
// amigo pelo WhatsApp (etapa obrigatória) → presente liberado.

export type ConfigIndicacao = {
  ligado: boolean;
  presente: string; // o que ganha (vazio = "presente surpresa")
  como_retirar: string;
  a_cada: number; // amigos avisados (válidos) por presente
  // quantos brindes existem no total (null = sem limite). Vale para os PRIMEIROS a
  // liberar (indicou + avisou), na ordem do aviso. Acabou: indicação continua,
  // presente não.
  estoque: number | null;
};

export const CONFIG_INDICACAO_PADRAO: ConfigIndicacao = {
  ligado: true,
  presente: "",
  como_retirar: "Mostre esta tela na recepção.",
  a_cada: 1,
  estoque: null,
};

export const SOBRE_MAX = 280;
export const POR_VEZ = 3;
export const MAX_POR_ENVIO = 12;

const texto = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

export function lerConfigIndicacao(v: unknown): ConfigIndicacao {
  if (!v || typeof v !== "object") return { ...CONFIG_INDICACAO_PADRAO };
  const o = v as Record<string, unknown>;
  const n = Math.round(Number(o.a_cada));
  return {
    ligado: o.ligado !== false,
    presente: texto(o.presente, 120),
    como_retirar: texto(o.como_retirar, 200) || CONFIG_INDICACAO_PADRAO.como_retirar,
    a_cada: Number.isFinite(n) && n >= 1 && n <= 10 ? n : 1,
    estoque: lerEstoque(o.estoque),
  };
}

export function lerEstoque(v: unknown): number | null {
  if (v === null || v === undefined || String(v).trim() === "") return null;
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 0 && n <= 10_000 ? n : null;
}

// Marca da academia, vinda da ponte do site. `de` já com o artigo certo:
// "da Academia X", "do Box Y".
export type MarcaIndicacao = { nome: string; de: string };

export const nomeDoPresente = (c: ConfigIndicacao, marca: MarcaIndicacao) => c.presente || `Presente surpresa ${marca.de}`;

// CONTRATO COM O CorePV (régua de indicação, modules/leads_site/sync.py): o
// amigo vira lead com origem "indicacao", e o CorePV monta a mensagem dele
// lendo a observação "Indicado por <nome completo>: <sobre>" e, de reserva, o
// interesse "Indicação de <primeiro nome>". Mudar estes formatos quebra a
// mensagem da amiga do outro lado, em silêncio. O teste guarda.
export const ORIGEM_INDICACAO = "indicacao";
export const observacaoDaIndicacao = (indicador: string, sobre: string) =>
  `Indicado por ${indicador}${sobre ? `: ${sobre}` : ""}`.slice(0, 300);
export const interesseDaIndicacao = (indicador: string) =>
  `Indicação de ${indicador.split(/\s+/)[0]}`.slice(0, 160);

// Telefone brasileiro → só dígitos com DDD, sem o 55. null se não parece celular/fixo.
export function telefoneBr(v: string): string | null {
  let d = String(v ?? "").replace(/\D/g, "");
  if (d.length >= 12 && d.startsWith("55")) d = d.slice(2);
  if (d.length < 10 || d.length > 11) return null;
  if (Number(d.slice(0, 2)) < 11) return null;
  return d;
}

// Chave para comparar telefones (últimos 8 dígitos + DDD): pega o mesmo número
// com ou sem o 9 da frente e com ou sem 55.
export function chaveTelefone(v: string): string {
  const d = String(v ?? "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  return d.length >= 10 ? d.slice(0, 2) + d.slice(-8) : d;
}

export type AmigoEntrada = { nome: string; telefone: string; sobre: string };
export type AmigoValido = { nome: string; telefone: string; sobre: string };

// Linhas totalmente vazias são ignoradas; linha começada precisa de nome e
// WhatsApp válido. Telefone repetido no envio ou igual ao do próprio aluno: erro.
export function validarAmigos(lista: AmigoEntrada[], meuWhatsapp: string): { ok: true; amigos: AmigoValido[] } | { ok: false; erro: string } {
  const amigos: AmigoValido[] = [];
  const vistos = new Set<string>();
  const eu = chaveTelefone(meuWhatsapp);
  for (const [i, a] of lista.slice(0, MAX_POR_ENVIO).entries()) {
    const nome = texto(a?.nome, 80);
    const telBruto = String(a?.telefone ?? "").trim();
    const sobre = texto(a?.sobre, SOBRE_MAX);
    if (!nome && !telBruto && !sobre) continue;
    const n = i + 1;
    if (!nome) return { ok: false, erro: `Falta o nome da amiga ${n}.` };
    const telefone = telefoneBr(telBruto);
    if (!telefone) return { ok: false, erro: `O WhatsApp de ${nome} não parece certo. Coloca com DDD.` };
    const k = chaveTelefone(telefone);
    if (eu && k === eu) return { ok: false, erro: "Esse WhatsApp é o seu. Indica uma amiga." };
    if (vistos.has(k)) return { ok: false, erro: `${nome} está repetido na lista.` };
    vistos.add(k);
    amigos.push({ nome, telefone, sobre });
  }
  if (!amigos.length) return { ok: false, erro: "Preenche pelo menos uma amiga (nome e WhatsApp)." };
  return { ok: true, amigos };
}

const primeiro = (n: string) => (n || "").trim().split(/\s+/)[0] || "";

// Mensagem que o ALUNO manda para a amiga, do WhatsApp dele.
export function mensagemParaAmigo(amigo: string, quemIndicou: string, marca: MarcaIndicacao): string {
  return (
    `Oi, ${primeiro(amigo)}! Te indiquei para a ${marca.nome}, a plataforma onde eu treino. ` +
    `A Lu e a Karla vão te chamar aqui no WhatsApp para te contar como funciona, sem compromisso. ` +
    `Quando chamarem, pode falar que foi indicação ${quemIndicou ? `da ${primeiro(quemIndicou)}` : "minha"}. Bora treinar juntas?`
  );
}

export const linkWhats = (telefone: string, msg: string) => `https://wa.me/55${telefone.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "")}?text=${encodeURIComponent(msg)}`;

// Distribui o estoque: cada presente "nasce" no aviso que completou o lote do
// aluno (o a_cada-ésimo amigo válido avisado). Ordena todos os nascimentos da
// academia por hora e só os `estoque` primeiros valem. Sem estoque: todos valem.
export function distribuirPresentes(
  todas: { indicador_id: string; valida: boolean; avisado_em: string | null }[],
  aCada: number,
  estoque: number | null,
): { porUsuario: Map<string, number>; liberados: number; restantes: number | null } {
  const n = Math.max(1, aCada);
  const porUser = new Map<string, string[]>();
  for (const i of todas) {
    if (!i.valida || !i.avisado_em) continue;
    const l = porUser.get(i.indicador_id) ?? [];
    l.push(i.avisado_em);
    porUser.set(i.indicador_id, l);
  }
  const nascimentos: { user: string; quando: string }[] = [];
  for (const [user, avisos] of porUser) {
    avisos.sort();
    for (let k = n - 1; k < avisos.length; k += n) nascimentos.push({ user, quando: avisos[k] });
  }
  nascimentos.sort((a, b) => a.quando.localeCompare(b.quando) || a.user.localeCompare(b.user));
  const validos = estoque === null ? nascimentos : nascimentos.slice(0, estoque);
  const porUsuario = new Map<string, number>();
  for (const v of validos) porUsuario.set(v.user, (porUsuario.get(v.user) ?? 0) + 1);
  return { porUsuario, liberados: validos.length, restantes: estoque === null ? null : Math.max(0, estoque - validos.length) };
}

// Presentes: a cada `a_cada` amigos VÁLIDOS e AVISADOS = 1 presente.
// `ganhosMax` (da distribuição do estoque) corta quem chegou depois do fim.
export function contaPresentes(indicacoes: { valida: boolean; avisado_em: string | null }[], aCada: number, entregues: number, ganhosMax?: number) {
  const contam = indicacoes.filter((i) => i.valida && i.avisado_em).length;
  const semLimite = Math.floor(contam / Math.max(1, aCada));
  const ganhos = ganhosMax === undefined ? semLimite : Math.min(semLimite, ganhosMax);
  const faltam = Math.max(1, aCada) - (contam % Math.max(1, aCada));
  return { contam, ganhos, entregues: Math.min(entregues, ganhos), aRetirar: Math.max(0, ganhos - entregues), faltamProProximo: faltam, semEstoque: semLimite - ganhos };
}
