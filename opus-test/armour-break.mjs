// Capture the two armour breaks through the game's breadfruit damage path.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { launch, root } from "./cdp.mjs";

const requireCanvas = createRequire(new URL("../tools/paint2rig/package.json", import.meta.url));
const { createCanvas, loadImage } = requireCanvas("@napi-rs/canvas");
const client = await launch(9393);

try {
  await client.send("Page.addScriptToEvaluateOnNewDocument", { source: `
    let nextFrame, timestamp = 1000;
    requestAnimationFrame = callback => { nextFrame = callback; return 1; };
    window.tickBoard = frames => {
      for (let i = 0; i < frames; i++) nextFrame(timestamp += 1000 / 60);
    };
  ` });
  await client.open(844, 390);
  await client.evaluate(`(() => {
    const AG = AtollGarden;
    const render = AG.World3D.render;
    AG.World3D.render = function (ctx, state, sprites) {
      window.board = state;
      return render.call(this, ctx, state, sprites);
    };
    tickBoard(130);
    board.banner = null;
    board.spirits = [
      ["santhi_mariyambu", 1, 7.1],
      ["bodu_fureytha", 4, 7.1]
    ].map(([type, row, wx], id) => {
      const def = AG.SPIRIT_DEFS[type];
      return {
        id, type, row, wx, wz: (row + 0.5) * AG.CONFIG.CELL_Z,
        hp: def.hp, maxHp: def.hp, armor: def.armor, maxArmor: def.armor,
        speed: 0, attackTimer: 99, attackAnim: 0, hitFlash: 0,
        slowTimer: 0, burnTimer: 0, stunTimer: 0, panicTimer: 0, hasVaulted: true,
        vaultTimer: 0, dashTimer: 0, tetherTimer: 0, summonAnim: 0, animSeed: id
      };
    });
    window.landBreadfruit = (index, armorDamage) => {
      const { wx, wz } = board.spirits[index];
      board.projectiles.push({
        kind: "banbukeyo", lob: true, startX: wx, targetX: wx, startZ: wz, targetZ: wz,
        wx, wz, wy: 0.9, peakH: 1, elapsed: 0, duration: 0.01,
        damage: 1, armorDamage, splashDamage: 0, splashRadius: 0.3
      });
    };
    tickBoard(1);
  })()`);

  const panels = [];
  async function snapshot(label) {
    const { data } = await client.send("Page.captureScreenshot", { format: "png" });
    panels.push({ label, image: await loadImage(Buffer.from(data, "base64")) });
  }
  const drops = () => client.evaluate("board.spiritArmorDrops.map(drop => drop.part)");
  await snapshot("Full armour");
  await client.evaluate("landBreadfruit(1, board.spirits[1].maxArmor / 2); tickBoard(1)");
  assert.deepEqual(await drops(), []);
  await client.evaluate("landBreadfruit(0, board.spirits[0].armor); landBreadfruit(1, 1); tickBoard(17)");
  assert.deepEqual((await drops()).sort(), ["armor-shoulder", "sack"]);
  await snapshot("Sack and shoulder fall");
  await client.evaluate("tickBoard(42); landBreadfruit(1, board.spirits[1].armor); tickBoard(17)");
  assert.deepEqual((await drops()).sort(), ["armor-front", "armor-side", "club"]);
  await snapshot("Hip plates and beam fall");
  await client.evaluate("tickBoard(42)");
  assert.deepEqual(await drops(), []);
  assert.deepEqual(await client.evaluate("board.spirits.map(e => [e.armor, e.hp === e.maxHp])"),
    [[0, true], [0, true]]);
  assert.deepEqual(await client.evaluate("window.__opusErrors"), []);
  await snapshot("Armour gone");

  const crop = { x: 643, y: 124, width: 191, height: 224 };
  const gutter = 8, header = 27;
  const strip = createCanvas((crop.width + gutter) * panels.length + gutter, crop.height + header + gutter);
  const ctx = strip.getContext("2d");
  ctx.fillStyle = "#312116";
  ctx.fillRect(0, 0, strip.width, strip.height);
  ctx.fillStyle = "#f8e2b9";
  ctx.font = "bold 14px sans-serif";
  for (const [i, { label, image }] of panels.entries()) {
    const x = gutter + i * (crop.width + gutter);
    ctx.fillText(label, x, 19);
    ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height, x, header, crop.width, crop.height);
  }
  const out = process.argv[2] || "opus-test/overnight/armour-break.png";
  writeFileSync(join(root, out), strip.toBuffer("image/png"));
  console.log("Armour break capture saved", out);
} finally {
  await client.close();
}
