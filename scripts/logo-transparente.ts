import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const NO_BROWSER = `async (src) => {
  const img = new Image();
  img.src = "data:image/png;base64," + src;
  await new Promise((r) => (img.onload = r));
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height);
  const px = d.data;
  const W = c.width, H = c.height;
  const visitado = new Uint8Array(W * H);
  const fila = [];
  for (let x = 0; x < W; x++) { fila.push(x, x + (H - 1) * W); }
  for (let y = 0; y < H; y++) { fila.push(y * W, W - 1 + y * W); }
  while (fila.length) {
    const p = fila.pop();
    if (visitado[p]) continue;
    visitado[p] = 1;
    const i = p * 4;
    if (!(px[i] < 60 && px[i+1] < 60 && px[i+2] < 60)) continue;
    px[i + 3] = 0;
    const x = p % W, y = (p / W) | 0;
    if (x > 0) fila.push(p - 1);
    if (x < W - 1) fila.push(p + 1);
    if (y > 0) fila.push(p - W);
    if (y < H - 1) fila.push(p + W);
  }
  // decontamina a borda: pixels opacos encostados na área transparente
  // ganham alpha proporcional ao brilho (remove o halo escuro do fundo)
  const borda = [];
  for (let p2 = 0; p2 < W * H; p2++) {
    const i2 = p2 * 4;
    if (px[i2 + 3] === 0) continue;
    const x2 = p2 % W, y2 = (p2 / W) | 0;
    const viz = [];
    if (x2 > 0) viz.push(p2 - 1);
    if (x2 < W - 1) viz.push(p2 + 1);
    if (y2 > 0) viz.push(p2 - W);
    if (y2 < H - 1) viz.push(p2 + W);
    if (viz.some((v) => px[v * 4 + 3] === 0)) borda.push(p2);
  }
  for (const p2 of borda) {
    const i2 = p2 * 4;
    const m = Math.max(px[i2], px[i2 + 1], px[i2 + 2]);
    const a = Math.min(255, Math.round(m * 1.15));
    if (a < 250) {
      const f = a > 0 ? 255 / a : 0;
      px[i2] = Math.min(255, px[i2] * f);
      px[i2 + 1] = Math.min(255, px[i2 + 1] * f);
      px[i2 + 2] = Math.min(255, px[i2 + 2] * f);
      px[i2 + 3] = a;
    }
  }
  ctx.putImageData(d, 0, 0);
  // corta as margens transparentes (com folga de 4px)
  let minX = W, minY = H, maxX = 0, maxY = 0;
  for (let y2 = 0; y2 < H; y2++) for (let x2 = 0; x2 < W; x2++) {
    if (px[(y2 * W + x2) * 4 + 3] > 8) {
      if (x2 < minX) minX = x2; if (x2 > maxX) maxX = x2;
      if (y2 < minY) minY = y2; if (y2 > maxY) maxY = y2;
    }
  }
  const pad = 4;
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maxX = Math.min(W - 1, maxX + pad); maxY = Math.min(H - 1, maxY + pad);
  const c2 = document.createElement("canvas");
  c2.width = maxX - minX + 1; c2.height = maxY - minY + 1;
  c2.getContext("2d").drawImage(c, minX, minY, c2.width, c2.height, 0, 0, c2.width, c2.height);
  return c2.toDataURL("image/png");
}`;

async function main() {
  const b64 = fs.readFileSync(path.join(process.cwd(), "../identidade/logo.png")).toString("base64");
  const browser = await puppeteer.launch({
    executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
  });
  const page = await browser.newPage();
  const dataUrl: string = (await page.evaluate(`(${NO_BROWSER})("${b64}")`)) as string;
  await browser.close();
  fs.writeFileSync(path.join(process.cwd(), "public/logo.png"), Buffer.from(dataUrl.split(",")[1], "base64"));
  console.log("logo transparente salva");
}
main();
