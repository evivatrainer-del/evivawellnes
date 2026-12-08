// Liga o card do CRM (lead do site) à conta da aluna no Clube, para a admin
// liberar o plano ali mesmo. Casa pelo e-mail ou pelos últimos 11 dígitos do
// WhatsApp (o lead pode vir com ou sem 55, com ou sem máscara).

const telefone = (v: string | null | undefined) => (v ?? "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "").slice(-11);
const email = (v: string | null | undefined) => (v ?? "").trim().toLowerCase();

export function contasDosLeads<C extends { email: string; whatsapp: string }>(
  leads: { id: string; email?: string | null; telefone: string }[],
  contas: C[],
): Record<string, C> {
  const porEmail = new Map<string, C>();
  const porTel = new Map<string, C>();
  for (const c of contas) {
    if (email(c.email)) porEmail.set(email(c.email), c);
    const t = telefone(c.whatsapp);
    if (t.length >= 10) porTel.set(t, c);
  }
  const out: Record<string, C> = {};
  for (const l of leads) {
    const t = telefone(l.telefone);
    const c = (email(l.email) && porEmail.get(email(l.email))) || (t.length >= 10 ? porTel.get(t) : undefined);
    if (c) out[l.id] = c;
  }
  return out;
}
