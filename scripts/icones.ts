// Gera favicon (transparente) e ícones PWA (fundo preto) a partir da logo.
import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const FN = `async (b64) => {
  const img = new Image();
  img.src = "data:image/png;base64," + b64;
  await new Promise((r) => (img.onload = r));
  const fazer = (tam, fundo) => {
    const c = document.createElement("canvas");
    c.width = tam; c.height = tam;
    const ctx = c.getContext("2d");
    if (fundo) { ctx.fillStyle = fundo; ctx.fillRect(0, 0, tam, tam); }
    const escala = (tam * 0.88) / img.width;
    const w = img.width * escala, h = img.height * escala;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, (tam - w) / 2, (tam - h) / 2, w, h);
    return c.toDataURL("image/png");
  };
  return {
    favicon: fazer(256, null),
    icon192: fazer(192, "#000000"),
    icon512: fazer(512, "#000000"),
    apple: fazer(180, "#000000"),
  };
}`;

async function main() {
  const b64 = fs.readFileSync(path.join(process.cwd(), "public/logo.png")).toString("base64");
  const browser = await puppeteer.launch({
    executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
  });
  const page = await browser.newPage();
  const r = (await page.evaluate(`(${FN})("${b64}")`)) as Record<string, string>;
  await browser.close();
  const salvar = (dataUrl: string, destino: string) =>
    fs.writeFileSync(destino, Buffer.from(dataUrl.split(",")[1], "base64"));
  salvar(r.favicon, "src/app/icon.png");
  salvar(r.icon192, "public/icon-192.png");
  salvar(r.icon512, "public/icon-512.png");
  salvar(r.apple, "public/apple-icon.png");
  console.log("ícones gerados");
}
main();
