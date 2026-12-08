// Renders layout options A/B/C in the real game (CSS + DOM moves injected for the preview only)
import { launch, sleep } from "../cdp.mjs";
const TOOL_CARD = `
.yard-tool-btn{flex-direction:column!important;justify-content:center!important;align-items:center!important;gap:1px!important;}
.yard-tool-btn .tool-icon{width:34px!important;height:34px!important;}
.yard-tool-btn .yard-tool-meta,.yard-tool-btn .yard-tool-name,.yard-tool-btn .yard-tool-sub{display:flex!important;position:static!important;flex-direction:column;align-items:center;}
.yard-tool-btn .yard-tool-name{font-size:11px!important;line-height:1;} .yard-tool-btn .yard-tool-sub{font-size:9px!important;line-height:1;}
.yard-tool-btn{background:linear-gradient(#f3e2bd,#d9bf8c)!important;color:#4a2a17!important;border:1.5px solid #5a3420!important;border-radius:6px!important;box-shadow:inset 0 1px #fff6dc,0 2px 0 #3b2214!important;}
.yard-tool-btn .yard-tool-sub{color:#7a4a28!important;}
.yard-tool-btn .hotkey-tag{display:none!important;}`;
const V = {
  A: { css: TOOL_CARD + `
@media (orientation: landscape){.hud-tools{gap:4px!important;padding:0!important;background:none!important;border:0!important;box-shadow:none!important;}
.yard-tool-btn{min-width:62px!important;width:62px;min-height:60px!important;height:60px;padding:2px!important;}}
@media (orientation: portrait){.yard-tool-btn{min-width:64px!important;min-height:54px!important;height:54px;}}`, js: `` },
  B: { css: TOOL_CARD + `
@media (orientation: landscape){
.app-shell{flex-direction:column!important;}
.seed-dock{order:0;position:relative!important;inset:auto!important;width:100%!important;height:66px!important;flex:0 0 66px!important;display:flex!important;flex-direction:row!important;align-items:stretch;gap:4px;padding:4px 6px 4px max(6px,var(--safe-left))!important;border-width:0 0 2px 0!important;}
.shelf-plants{display:flex!important;flex-direction:row!important;gap:4px!important;height:100%;}
.shelf-plants .seed-card{width:58px!important;height:100%!important;flex:0 0 58px!important;}
.seed-dock .iru-bank{flex:0 0 auto;align-self:stretch;}
.seed-dock .hud-tools{display:flex;gap:4px;padding:0!important;margin-left:6px;background:none!important;border:0!important;box-shadow:none!important;}
.seed-dock .yard-tool-btn{width:58px;min-width:58px!important;height:100%!important;padding:2px!important;}
.seed-dock .hud-menu{margin-left:auto;align-self:center;}
.gaadiyaa-slot-card{display:none!important;}
.play-stage{flex:1 1 auto!important;min-height:0;}
.hud-top-left{display:none!important;}
}
@media (orientation: portrait){.seed-dock{grid-template-columns:repeat(5,minmax(0,1fr))!important;} .seed-dock .hud-tools{display:contents;} .seed-dock .yard-tool-btn{height:68px!important;min-width:0!important;}}`,
    js: `(function(){if(!matchMedia('(orientation: landscape)').matches){const d=document.querySelector('.seed-dock');d.appendChild(document.querySelector('.hud-tools'));return;}
      const d=document.querySelector('.seed-dock');d.insertBefore(document.getElementById('hud-iru-pill'),d.firstChild);d.appendChild(document.querySelector('.hud-tools'));d.appendChild(document.querySelector('.hud-menu'));})()` },
  C: { css: TOOL_CARD + `
@media (orientation: landscape){.seed-dock{display:flex!important;flex-direction:column!important;gap:3px;}
.shelf-plants{flex:1 1 auto;min-height:0;}
.seed-dock .hud-tools{display:flex;flex-direction:column;gap:3px;padding:3px 0 0!important;border-top:2px solid #3c2215!important;background:none!important;box-shadow:none!important;}
.seed-dock .yard-tool-btn{width:100%;min-width:0!important;height:56px!important;flex:0 0 56px;padding:2px!important;}
.gaadiyaa-slot-card{display:none!important;}}
@media (orientation: portrait){.seed-dock{grid-template-columns:repeat(5,minmax(0,1fr))!important;} .seed-dock .hud-tools{display:contents;} .seed-dock .yard-tool-btn{height:68px!important;min-width:0!important;}}`,
    js: `(function(){const d=document.querySelector('.seed-dock');d.appendChild(document.querySelector('.hud-tools'));})()` },
};
const b = await launch(9409);
try {
  for (const [w, h, tag] of [[844, 390, "l"], [390, 844, "p"]]) {
    for (const k of Object.keys(V)) {
      await b.open(w, h);
      await b.evaluate(`(function(){const s=document.createElement('style');s.textContent=${JSON.stringify(V[k].css)};document.head.appendChild(s);${V[k].js}})()`);
      await b.evaluate(`window.dispatchEvent(new Event('resize'))`);
      await sleep(700);
      await b.tapEl("#btn-broom"); await sleep(300);
      await b.shot(`opus-test/layout/${k}-${tag}.png`);
    }
  }
} finally { await b.close(); }
