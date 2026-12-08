// MÓDULO COMPARTILHADO (academia-modulos/crm) — não editar no site.
// O que o CRM precisa de um lead. Os sites têm o próprio tipo `Lead` com
// estes campos (e às vezes mais); o quadro só olha estes.

export type LeadCrm = {
  id: string;
  nome: string;
  telefone: string;
  email?: string | null;
  interesse?: string | null;
  // texto do interesse para MOSTRAR (o site pode reescrever "Hoje 10/08" →
  // "Qui 10/08"); vazio = mostra o interesse
  interesse_exibir?: string | null;
  origem?: string | null;
  criado_em: string;
  objetivo?: string | null;
  experiencia?: string | null;
  lesao?: string | null;
  cpf?: string | null;
  data_nascimento?: string | null;
  cep?: string | null;
  status: string;
  observacao?: string | null;
  // última mudança de coluna ou observação (SQL 001 do módulo). Sem o SQL
  // vem vazio e o selo conta da chegada.
  mexido_em?: string | null;
};

export type ColunaCrm = { status: string; titulo: string };
export type CoachCrm = { id: string; nome: string; whatsapp: string };
export type FichaCrm = { cpf: string; dataNascimento: string; email: string; cep: string };

// Textos do WhatsApp de cada academia (vêm da ponte). Variáveis:
// {primeiro} = primeiro nome, {interesse} = aula marcada (ou "sem preferência").
export type TextosCrm = {
  lead: string;
  // primeira linha da mensagem para o coach ("Aula experimental confirmada:")
  coach: string;
};

// O que a ponte de cada site entrega para as ações do CRM. Cada site mantém as
// próprias regras e efeitos (ex.: Matriculou → aluno).
export type AcoesCrmSite = {
  mover: (id: string, status: string, observacao?: string) => Promise<{ erro?: string } | void>;
  observacao: (id: string, observacao: string) => Promise<{ erro?: string } | void>;
  ficha: (id: string, ficha: FichaCrm) => Promise<{ erro?: string } | void>;
  excluir: (id: string) => Promise<{ erro?: string } | void>;
};

// EVIVA: conta da aluna no Clube ligada ao lead (pelo e-mail ou WhatsApp).
export type ContaCrm = {
  id: string;
  nome: string;
  email: string;
  whatsapp: string;
  plano_escolhido: string | null;
  plano_ativo: string | null;
  plano_validade: string | null;
  plano_pausado: boolean;
};
