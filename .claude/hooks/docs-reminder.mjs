// Before Claude commits: the site changed but no project doc did? Send Claude back to update them or say why not.
// Runs on every Bash call (.claude/settings.json). Exit code 2 stops the command and shows Claude the message.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const SITE = /^(src|public)\/(?!.*\.test\.)/;
const DOCS = /^(CLAUDE|PROJECT_CONTEXT|DESIGN)\.md$|^docs\/adr\/|^\.claude\/skills\//;

/** True when this command commits a site change with no doc change and no "Docs: <reason>" line. */
export function needsReminder(command, files) {
  if (!/\bgit\b[^\n;&|]*\bcommit\b/.test(command)) return false;
  if (/\bDocs: \w/.test(command)) return false;
  return files.some((f) => SITE.test(f)) && !files.some((f) => DOCS.test(f));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { tool_input, cwd } = JSON.parse(readFileSync(0, "utf8"));
  // Everything not committed yet, staged or not: `git add … && git commit …` is often one command
  const files = execFileSync("git", ["status", "--porcelain", "-z", "--no-renames", "-uall"], { cwd, encoding: "utf8" })
    .split("\0")
    .filter(Boolean)
    .map((line) => line.slice(3));
  if (needsReminder(tool_input?.command ?? "", files)) {
    console.error(
      'The site changed but no project doc did. Read "Keeping the docs true" in CLAUDE.md, then either update the right file ' +
        'and add it to this commit, or add a line "Docs: <why nothing changes>" to the commit message.',
    );
    process.exit(2);
  }
}
