import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const banned = [/<audio|<video|AudioContext|new Audio|speechSynthesis/, /\beval\(|new Function/, /innerHTML|outerHTML|insertAdjacentHTML/, /service_role["']?\s*[:=]|sb_secret_\w/];
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const hits = ["src", "public"].flatMap(walk).filter((file) => banned.some((re) => re.test(readFileSync(file, "utf8"))));
if (hits.length) {
  console.error("Rule violations in:", hits);
  process.exit(1);
}
console.log("All content rules passed.");
