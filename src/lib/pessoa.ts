// Máscaras e validações de dado pessoal. Compartilhado entre a ficha de
// matrícula da /experimental (AgendarAula) e a assinatura do PARQ — o CPF
// precisa ser validado igual nos dois lugares.

export const soDigitos = (v: string) => v.replace(/\D/g, "");

export const mascaraCpf = (v: string) =>
  soDigitos(v)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");

export const mascaraCep = (v: string) => soDigitos(v).slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2");

// Validação real de CPF (dígitos verificadores) — evita 111.111.111-11 e
// número digitado errado entrando no CRM.
export function cpfValido(valor: string) {
  const cpf = soDigitos(valor);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  for (const [tamanho, posicao] of [[9, 10], [10, 11]]) {
    let soma = 0;
    for (let i = 0; i < tamanho; i++) soma += Number(cpf[i]) * (posicao - i);
    const digito = ((soma * 10) % 11) % 10;
    if (digito !== Number(cpf[tamanho])) return false;
  }
  return true;
}

// Idade em anos completos. Fora de componente de propósito: lê o relógio,
// então não pode ser chamada durante a render (regra de pureza do React).
export function idade(nascimento: string, referencia = new Date()) {
  const [ano, mes, dia] = nascimento.split("-").map(Number);
  if (!ano || !mes || !dia) return NaN;
  let anos = referencia.getFullYear() - ano;
  const mesRef = referencia.getMonth() + 1;
  if (mesRef < mes || (mesRef === mes && referencia.getDate() < dia)) anos--;
  return anos;
}

export function validaNascimento(v: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return "Coloca sua data de nascimento.";
  const anos = idade(v);
  if (Number.isNaN(anos) || anos < 3 || anos > 100) return "Confere essa data.";
  return "";
}

// 1990-07-26 -> 26/07/1990
export const dataBr = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v.split("-").reverse().join("/") : v);
