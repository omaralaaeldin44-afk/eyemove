// يولّد ملفات الصوت العربي المسجّلة مسبقًا لكل جملة ثابتة في التطبيق.
//
//   node scripts/generate-speech-clips.js
//
// يعمل على Windows فقط، ويحتاج صوتًا عربيًا من أصوات OneCore (مثل Microsoft Hoda):
// الإعدادات ← الوقت واللغة ← الكلام ← إضافة أصوات ← العربية.
// الناتج: public/speech/ar/<hash>.mp3 و src/lib/speech-clips.json (خريطة النص ← الملف).
// الملفات الموجودة لا يُعاد توليدها؛ والملفات التي لم يعد لها نص تُحذف.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { collectClipTexts } from "../src/lib/speech-clip-texts.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "speech", "ar");
const mapFile = join(root, "src", "lib", "speech-clips.json");
const synthScript = join(root, "scripts", "synthesize-arabic.ps1");

function clipName(text) {
  return `${createHash("sha256").update(text, "utf8").digest("hex").slice(0, 16)}.mp3`;
}

if (process.platform !== "win32") {
  console.error("This script uses the Windows speech engine; run it on Windows.");
  process.exit(1);
}

const texts = collectClipTexts();
const clips = {};
const names = new Set();
for (const text of texts) {
  const file = clipName(text);
  if (names.has(file)) throw new Error(`Clip name collision for: ${text}`);
  names.add(file);
  clips[text] = file;
}

mkdirSync(outDir, { recursive: true });
const manifest = join(tmpdir(), `eyemove-speech-${process.pid}.json`);
writeFileSync(manifest, JSON.stringify(texts.map((text) => ({ file: clips[text], text }))), "utf8");
try {
  execFileSync(
    "powershell.exe",
    ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", synthScript, "-Manifest", manifest, "-OutDir", outDir],
    { stdio: "inherit" },
  );
} finally {
  rmSync(manifest, { force: true });
}

let removed = 0;
for (const file of readdirSync(outDir)) {
  if (!names.has(file)) {
    rmSync(join(outDir, file));
    removed += 1;
  }
}

const missing = texts.filter((text) => !readdirSync(outDir).includes(clips[text]));
if (missing.length) throw new Error(`Missing audio for ${missing.length} phrases, e.g. ${missing[0]}`);

writeFileSync(mapFile, `${JSON.stringify({ voice: "ar-EG female", clips }, null, 0)}\n`, "utf8");
console.log(`${texts.length} Arabic clips ready in public/speech/ar (${removed} stale removed).`);
