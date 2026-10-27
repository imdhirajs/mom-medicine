// Generates the dashboard's 3D artwork with Kie AI, then cuts out the background.
// Usage (from dashboard/):  node scripts/generate-images.mjs [name ...]
// Reads KIE_API_KEY from .env.kie.local. Writes PNGs to public/img/.

import { readFileSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const envText = readFileSync(join(root, ".env.kie.local"), "utf8");
const KEY = envText.match(/^KIE_API_KEY=(.+)$/m)?.[1]?.trim();
if (!KEY) throw new Error("KIE_API_KEY is empty in .env.kie.local");

const BASE = "https://api.kie.ai/api/v1/jobs";
const STYLE =
  "Premium 3D render, glossy frosted-glass material with soft inner glow and subtle iridescent highlights, " +
  "lime green (#C4F23C) blending into teal, studio softbox lighting, centered, " +
  "plain pure white background, no text, no ground shadow, high detail.";

const IMAGES = {
  "hero-pills": `A floating cluster of one glass medicine capsule and two round tablets, tilted at playful angles. ${STYLE}`,
  "orb-morning": `A glass sphere containing a sunrise: half a sun rising over a horizon line, warm amber to lime glow. ${STYLE}`,
  "orb-afternoon": `A glass sphere containing a bright round sun with soft rays, golden yellow to lime glow. ${STYLE}`,
  "orb-night": `A glass sphere containing a crescent moon and one small star, deep indigo to teal glow. ${STYLE}`,
  "subha-avatar": "Close-up portrait of a kind, graceful Indian mother in her early 60s, wearing an elegant pastel sari, gentle warm smile, natural studio lighting, photorealistic, sharp focus, plain neutral background.",
  "rx-shield": `A floating 3D glass medical prescription clipboard with glowing lime green and teal accents, and a medical cross shield. ${STYLE}`,
};

async function call(path, init) {
  const res = await fetch(`${BASE}/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
  });
  const json = await res.json();
  if (json.code !== 200) throw new Error(`${path}: ${json.code} ${json.msg}`);
  return json.data;
}

async function runTask(model, input) {
  const { taskId } = await call("createTask", { method: "POST", body: JSON.stringify({ model, input }) });
  for (let i = 0; i < 90; i++) {
    await new Promise((r) => setTimeout(r, 4000));
    const t = await call(`recordInfo?taskId=${taskId}`, { method: "GET" });
    if (t.state === "success") return JSON.parse(t.resultJson).resultUrls[0];
    if (t.state === "fail") throw new Error(`${model} failed: ${t.failMsg ?? t.failCode}`);
  }
  throw new Error(`${model} timed out`);
}

async function save(url, file) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed: ${res.status}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

async function makeImage(name, prompt) {
  const raw = await runTask("nano-banana-2", {
    prompt,
    aspect_ratio: "1:1",
    resolution: "1K",
    output_format: "png",
  });
  let finalUrl = raw;
  try {
    finalUrl = await runTask("recraft/remove-background", { image: raw });
  } catch (e) {
    console.warn(`${name}: background removal failed, keeping the original (${e.message})`);
  }
  await save(finalUrl, join(root, "public/img", `${name}.png`));
  console.log(`done: ${name}`);
}

mkdirSync(join(root, "public/img"), { recursive: true });
const wanted = process.argv.slice(2);
const names = (wanted.length ? wanted : Object.keys(IMAGES)).filter((n) => {
  if (!IMAGES[n]) console.warn(`unknown image: ${n}`);
  return IMAGES[n];
});
const results = await Promise.allSettled(names.map((n) => makeImage(n, IMAGES[n])));
results.forEach((r, i) => r.status === "rejected" && console.error(`FAILED ${names[i]}: ${r.reason.message}`));
if (existsSync(join(root, "public/img"))) console.log("finished");
