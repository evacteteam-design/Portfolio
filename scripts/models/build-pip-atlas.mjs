// Bake the portfolio's original canvas artwork once, not every time a visitor opens the telescope.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const original = execFileSync("git", ["show", "aa4d682:public/pip.html"], { encoding: "utf8" });
function section(start, end) {
  const first = original.indexOf(start), last = original.indexOf(end, first);
  if (first < 0 || last < 0) throw new Error(`Missing original drawing section: ${start}`);
  return original.slice(first, last);
}
const browser = [process.env.CHROME_PATH, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"].find(path => path && existsSync(path));
if (!browser) throw new Error("Set CHROME_PATH to a Chromium executable to rebuild the sprites.");
const temp = mkdtempSync(join(tmpdir(), "pip-atlas-"));
try {
  const page = join(temp, "sprites.html");
  writeFileSync(page, `<body><script>
    const TAU=Math.PI*2, cl=(v,a,b)=>Math.max(a,Math.min(v,b));
    ${section("const PLANETS=[", "PLANETS.forEach")}
    ${section("const hs=(x,y)", "PLANETS.forEach(p=>{p.spr")}
    const atlas=document.createElement("canvas");atlas.width=1600;atlas.height=832;
    const g=atlas.getContext("2d"),GW=mkGlow(45),RM=true,speaking=false,thinking=false,listening=false;
    const P={x:0,y:0,vx:0,vy:0,ax:0,ay:0,gx:0,gy:0,wave:0,blink:0},BH={x:1950,y:-950,r:120};let nearN=null;
    ${section("function star(x,y,R,r,n,rot)", "function drawNodes(")}
    PLANETS.forEach((p,i)=>g.drawImage(mkPlanet(p),i*320,0));
    g.drawImage(mkRing().sprite,0,320);
    for(let i=0;i<3;i++)g.drawImage(mkAsteroid(i+1,i===1),820+i*100,320);
    for(let i=0;i<6;i++){P.blink=i===1?1:0;P.wave=i===3?1:0;P.gx=i===4?-1:i===5?1:0;nearN=i===2?{x:0,y:0}:null;drawPip(i*256+128,710,53,i===3?.16:0)}
    document.body.textContent=atlas.toDataURL("image/png");
  </script></body>`);
  const html = execFileSync(browser, ["--headless", "--disable-gpu", `--user-data-dir=${join(temp,"profile")}`, "--dump-dom", pathToFileURL(page).href], { encoding: "utf8", maxBuffer: 8e6, stdio: ["ignore","pipe","ignore"] });
  const match = html.match(/<body>data:image\/png;base64,([A-Za-z0-9+/=]+)/);
  if (!match) throw new Error("Original Pip artwork did not render.");
  mkdirSync("public/island/sky", { recursive: true });
  await sharp(Buffer.from(match[1], "base64")).webp({ quality: 94, alphaQuality: 100 }).toFile("public/island/sky/pip-atlas.webp");
} finally {
  rmSync(temp, { recursive: true, force: true });
}
