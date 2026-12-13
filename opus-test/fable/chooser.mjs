// Walk through the choose-your-plants screen and save page shots of each step.
//   node opus-test/fable/chooser.mjs [outDir] [w] [h] [reduced]
import { boot, sleep } from "./lib.mjs";
const [out = ".fable/chooser", w = "844", h = "390", reduced = ""] = process.argv.slice(2);
const api = await boot({ w: +w, h: +h, touch: process.env.TOUCH ? process.env.TOUCH === "1" : +w < 1000, query: "run=chooser", manual: false, reducedMotion: !!reduced });
const { page } = api;
const shot = async name => api.save(out + "/" + name + "-" + w + "x" + h + ".png", await api.pagePng());
const st = () => api.ev(() => ({
  phase: (window.__agState || {}).phase,
  cls: document.querySelector(".app-shell").className,
  bank: Array.from(document.querySelectorAll("#shelf-plants > *")).map(e => e.dataset.tool || "-"),
  go: document.getElementById("btn-chooser-go").textContent + (document.getElementById("btn-chooser-go").disabled ? " (off)" : ""),
  count: document.getElementById("chooser-count").textContent,
  info: document.getElementById("chooser-info").textContent
}));
try {
  await page.waitForFunction(() => !document.getElementById("btn-start-game").disabled, null, { timeout: 20000 });
  await shot("00-title");
  await page.click("#btn-start-game");
  await page.waitForFunction(() => document.querySelector(".app-shell").classList.contains("is-choosing"), null, { timeout: 8000 });
  await sleep(900);
  await shot("01-open");
  console.log("open", JSON.stringify(await st()));

  const tapPick = id => page.click('.pick-card[data-pick="' + id + '"]');
  await tapPick("mirihi");
  await sleep(140);
  await shot("02-flying");
  await sleep(500);
  await tapPick("bilamagu");
  await sleep(450);
  await tapPick("ruh");
  await sleep(600);
  await shot("03-three");
  console.log("three", JSON.stringify(await st()));

  /* put one back by tapping it in the bank */
  await page.click('#shelf-plants .seed-card[data-tool="bilamagu"]');
  await sleep(160);
  await shot("04-return");
  await sleep(500);
  console.log("returned", JSON.stringify(await st()));

  await page.click("#btn-chooser-fill");
  await sleep(230);
  await shot("05-filling");
  await sleep(900);
  await shot("06-full");
  console.log("full", JSON.stringify(await st()));

  await page.click("#btn-chooser-go");
  await sleep(700);
  await shot("07-go");
  await sleep(1500);
  await shot("08-back");
  await page.waitForFunction(() => { const b = document.getElementById("btn-send-wave"); return b && !b.hidden; }, null, { timeout: 12000 });
  await sleep(1200);
  await shot("09-play");
  console.log("play", JSON.stringify(await st()));
  const errs = await api.ev(() => window.__errs || []);
  console.log("errors", JSON.stringify(errs), JSON.stringify(api.logs.slice(0, 6)));
} finally { await api.close(); }
