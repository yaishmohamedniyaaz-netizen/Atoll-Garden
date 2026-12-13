// Exercise the real input path, including implicit pointer capture and release.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");

async function check(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(pathToFileURL("index.html") + "?tuner");
  await page.evaluate(() => {
    __agTuner.stage([], []);
    setInterval(__agTuner.hold, 100);
  });
  await page.waitForFunction(() => __agTuner.state.phase === "prep");
  await page.waitForTimeout(750);
  const cdp = await page.context().newCDPSession(page);
  const send = (type, ...points) => cdp.send("Input.dispatchTouchEvent", {
    type, touchPoints: points.map(({x, y}, i) => ({ x, y, id: i + 1 }))
  });
  const begin = async selector => {
    const box = await page.locator(selector).boundingBox();
    await send("touchStart", { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  };
  const move = async (x, z, row, col) => {
    const finger = await page.evaluate(([x, z]) => {
      const { CONFIG, World3D, VIEW } = AtollGarden;
      const p = World3D.project(x * CONFIG.CELL_X, 0, z * CONFIG.CELL_Z);
      const b = document.querySelector("#game-canvas").getBoundingClientRect();
      return { x: b.left + (p.x + VIEW.padL) * b.width / (CONFIG.PIXEL_W + VIEW.padL + VIEW.padR),
        y: b.top + p.y * b.height / CONFIG.PIXEL_H + 30 };
    }, [x, z]);
    await send("touchMove", finger);
    const actual = await page.evaluate(() => {
      const r = document.querySelector(".drag-ghost")?.getBoundingClientRect();
      const t = __agTuner.state.hoverCell;
      return { x: r && r.left + r.width / 2, y: r && r.top + r.height / 2, tile: t && [t.row, t.col] };
    });
    assert.ok(Math.abs(finger.x - actual.x) < 1 && Math.abs(finger.y - actual.y - 30) < 1,
      JSON.stringify({ finger, actual, errors }));
    assert.deepEqual(actual.tile, row == null ? null : [row, col], JSON.stringify({x,z,actual}));
    return finger;
  };
  await begin('.seed-card[data-tool="mirihi"]');
  for (let col = 0; col < 8; col++) await move(col + 0.5, 2.5, 2, col);
  await move(1.5, 2.5, 2, 1);
  for (const x of [1.97, 2.04, 1.98, 2.06]) await move(x, 2.5, 2, 1);
  await move(2.16, 2.5, 2, 2);
  await move(1.95, 3.06, 2, 2);
  await move(1.82, 3.2, 3, 1);
  await move(2.04, 2.94, 3, 1);
  await send("touchEnd");
  assert.deepEqual(await page.evaluate(() => __agTuner.state.plants.map(p => [p.row,p.col])), [[3,1]]);
  for (const mode of ["cancel", "outside", "pause"]) {
    await begin('.seed-card[data-tool="ruh"]');
    await move(5.5, 1.5, 1, 5);
    if (mode === "outside") await move(8.25, 1.5, null);
    if (mode === "pause") await page.keyboard.press("Space");
    await send(mode === "cancel" ? "touchCancel" : "touchEnd");
    assert.equal(await page.locator(".drag-ghost").count(), 0);
    assert.equal(await page.evaluate(() => __agTuner.state.plants.length), 1);
  }
  assert.equal(await page.evaluate(() => __agTuner.state.paused), true);
  await page.keyboard.press("p");
  // A deck without Ruh must never select it after a tool or one-shot.
  await page.evaluate(() => {
    const s = __agTuner.state;
    s.loadout = s.loadout.filter(id => id !== "ruh");
  });
  for (const [selector, x, z, row, col] of [
    ["#btn-udhali", 1.5, 3.5, 3, 1],
    ["#btn-broom", 4.5, 4.5, 4, -1],
    ['.seed-card[data-tool="mirus"]', 7.5, 0.5, 0, 7]
  ]) {
    await begin(selector);
    await move(x,z,row,col);
    await send("touchEnd");
    assert.equal(await page.evaluate(() => __agTuner.state.selectedTool), "mirihi");
  }
  assert.deepEqual(await page.evaluate(() => {
    const s = __agTuner.state;
    return [s.plants.map(p => p.type), s.stats.broomsUsed, s.grid[0][7]?.type];
  }), [["mirus"], 1, "mirus"]);
  assert.deepEqual(errors, []);
  console.log("PASS", width, height, "tracking, seams, reversal, release, cancel, outside, pause, tools, deck fallback");
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.ATOLL_CHROME || undefined });
  try {
    for (const [w,h] of [[844,390], [1024,768], [390,844]]) await check(browser,w,h);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
