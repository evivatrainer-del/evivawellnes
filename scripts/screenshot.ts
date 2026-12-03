// Captura páginas do site rolando como uma pessoa (dispara as animações
// de whileInView) e salva screenshot de página inteira.
// Uso: npx tsx scripts/screenshot.ts <url> <saida.png> [larguraxaltura]
import puppeteer from "puppeteer-core";

const [url, saida, tamanho] = process.argv.slice(2);
const [w, h] = (tamanho ?? "1300x900").split("x").map(Number);

async function main() {
  const browser = await puppeteer.launch({
    executablePath:
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
  });
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await page.goto(url, { waitUntil: "networkidle0", timeout: 30000 });

  // rola até o fim em passos pra disparar as animações de entrada
  await page.evaluate(async () => {
    const passo = 500;
    for (let y = 0; y <= document.body.scrollHeight; y += passo) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 900));
    // captura instantânea corre na frente do AOS — força o estado final
    document
      .querySelectorAll("[data-aos]")
      .forEach((el) => el.classList.add("aos-animate"));
  });

  await page.screenshot({ path: saida as `${string}.png`, fullPage: true });
  await browser.close();
  console.log("salvo:", saida);
}

main();
