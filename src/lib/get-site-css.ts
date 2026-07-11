import { readFileSync } from "fs";
import { join } from "path";

/** Inline site CSS — works even when external stylesheet fails to load (e.g. Cursor preview). */
export function getSiteCss(): string {
  return readFileSync(join(process.cwd(), "src/app/site.css"), "utf8");
}
