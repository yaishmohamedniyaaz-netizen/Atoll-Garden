import { launch, sleep } from "../cdp.mjs";
const b = await launch(9414);
try { await b.open(844, 390); await sleep(500);
  console.log(await b.evaluate(`(function(){const W=AtollGarden.World3D,C=AtollGarden.CONFIG;const o={};for(const x of [-0.5,0,8,8.5,9.25,10,11]){o[x]=[0,2.5,6].map(z=>Math.round(W.project(x,0,z).x)).join(',')}return JSON.stringify(o)+' rows '+C.ROWS+' cellz '+C.CELL_Z})()`));
} finally { await b.close(); }
