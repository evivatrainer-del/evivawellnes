#!/usr/bin/env node
/*
  QA ao vivo do site, mobile e desktop. Roda contra uma URL de verdade —
  local em dev ou produção depois do deploy:

    node scripts/qa-site.mjs                       # http://localhost:3000
    node scripts/qa-site.mjs https://www.evivawellness.com.br

  Confere o que já quebrou em site de academia antes: rolagem lateral no
  celular, erro de console e o chip do quadro de horários abrindo o modal de
  agendamento (que é o caminho do lead). Salva screenshot de página inteira.

  ⚠️ Não existe banco de staging. Se você for até o fim do modal em produção,
  grava lead de verdade — use nome reconhecível e apague depois.
*/
import { chromium, devices } from "playwright";

const BASE = process.argv[2] ?? "http://localhost:3000";
const erros = [];
const b = await chromium.launch();

async function checar(nome, ctxOpts, saida) {
  const ctx = await b.newContext(ctxOpts);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erros.push(`[${nome}] pageerror: ${e.message}`));
  p.on("console", (m) => {
    if (m.type() === "error") erros.push(`[${nome}] console: ${m.text()}`);
  });

  await p.goto(BASE, { waitUntil: "networkidle" });
  // A abertura leva ~5,5s pra sair sozinha; um toque pula. Sem isso ela
  // continua por cima na hora do screenshot e o print sai mentindo.
  const abertura = p.locator('[aria-label^="Abertura"]');
  if (await abertura.count()) {
    await abertura.click({ force: true });
    await abertura.waitFor({ state: "detached", timeout: 8000 }).catch(() => {});
  }
  await p.waitForTimeout(400);

  // rola em passos pra disparar as animações de entrada
  await p.evaluate(async () => {
    for (let y = 0; y <= document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 90));
    }
    window.scrollTo(0, 0);
  });
  await p.waitForTimeout(600);

  const largura = await p.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  if (largura.scroll > largura.inner + 1) {
    erros.push(
      `[${nome}] ROLAGEM LATERAL: scrollWidth ${largura.scroll} > innerWidth ${largura.inner}`,
    );
  }
  await p.screenshot({ path: saida, fullPage: true });

  /*
    O clique vai por dispatchEvent: o Playwright reposiciona o elemento sob o
    header fixo a cada retry, e o alvo aqui fica perto do topo.
  */
  // o alvo é o BOTÃO dentro do <li data-chip>: evento disparado no li não
  // desce pro handler do React, que está no botão
  const chip = p.locator("[data-chip] button, [data-chip] a").first();
  if (await chip.count()) {
    await chip.dispatchEvent("click");
    await p.waitForTimeout(900);
    if ((await p.locator("text=Que dia você quer vir?").count()) === 0) {
      erros.push(`[${nome}] chip do quadro NÃO abriu o modal de agendamento`);
    } else {
      await p.screenshot({ path: saida.replace(".png", "-modal.png") });
    }
  } else {
    erros.push(`[${nome}] nenhum chip de horário na página`);
  }

  await ctx.close();
}

await checar("mobile", { ...devices["iPhone 13"] }, "qa-mobile.png");
await checar("desktop", { viewport: { width: 1440, height: 900 } }, "qa-desktop.png");
await b.close();

if (erros.length) {
  console.error("PROBLEMAS:\n" + erros.join("\n"));
  process.exit(1);
}
console.log("✓ QA: sem rolagem lateral, sem erro de console, modal abre pelo chip");
