#!/usr/bin/env node
/*
  Guarda contra uma regressão clássica: a grade de horários escrita à mão em
  vários componentes, saindo de sincronia entre eles.

  Aqui, hora só existe em src/lib/grade.ts. Se aparecer em .tsx, o build falha.
  Roda no prebuild.
*/
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const RAIZ = new URL("..", import.meta.url).pathname;
const ALVOS = ["src/app", "src/components"];
const HORA = /\b([01]?\d|2[0-3]):[0-5]\d\b/;

/**
 * Remove comentários antes de procurar. Comentário pode (e deve) citar horário
 * pra explicar uma decisão — o que não pode é hora virar DADO num componente.
 * Rastreia bloco `/* *\/` de linha em linha, senão a continuação escapa.
 */
function semComentarios(linhas) {
  let emBloco = false;
  return linhas.map((linha) => {
    let saida = "";
    let i = 0;
    while (i < linha.length) {
      if (emBloco) {
        const fim = linha.indexOf("*/", i);
        if (fim === -1) return saida;
        emBloco = false;
        i = fim + 2;
        continue;
      }
      const bloco = linha.indexOf("/*", i);
      const linhaUnica = linha.indexOf("//", i);
      if (linhaUnica !== -1 && (bloco === -1 || linhaUnica < bloco)) {
        return saida + linha.slice(i, linhaUnica);
      }
      if (bloco !== -1) {
        saida += linha.slice(i, bloco);
        emBloco = true;
        i = bloco + 2;
        continue;
      }
      return saida + linha.slice(i);
    }
    return saida;
  });
}

function arquivos(dir) {
  const saida = [];
  let itens;
  try {
    itens = readdirSync(dir);
  } catch {
    return saida;
  }
  for (const item of itens) {
    const caminho = join(dir, item);
    if (statSync(caminho).isDirectory()) saida.push(...arquivos(caminho));
    else if (caminho.endsWith(".tsx")) saida.push(caminho);
  }
  return saida;
}

const achados = [];
for (const alvo of ALVOS) {
  for (const arq of arquivos(join(RAIZ, alvo))) {
    const linhas = semComentarios(readFileSync(arq, "utf8").split("\n"));
    linhas.forEach((linha, i) => {
      const m = linha.match(HORA);
      if (m) achados.push(`${relative(RAIZ, arq)}:${i + 1}  ${m[0]}  →  ${linha.trim().slice(0, 80)}`);
    });
  }
}

if (achados.length) {
  console.error("\n✖ Horário escrito à mão em componente:\n");
  achados.forEach((a) => console.error("  " + a));
  console.error("\n  A grade tem fonte única: src/lib/grade.ts. Importe de lá.\n");
  process.exit(1);
}
console.log("✓ check:grade — nenhum horário escrito à mão");
