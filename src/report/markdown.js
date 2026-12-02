import { fmt, usd, pct } from "./model.js";

// GFM reads table, inline HTML and Markdown punctuation before decoding character references.
// Keep external text on one line and encode punctuation wherever it is interpolated.
export function markdownText(value) {
  return String(value)
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]+/g, " ")
    .replace(/[!-/:-@\[-`{-~]/g, (char) => `&#${char.charCodeAt(0)};`);
}

export function render(m, { title = "MCP tool token cost" } = {}) {
  const t = m.totals;
  const L = [`## ${markdownText(title)}`, ""];
  L.push(`**${fmt(t.sent)} tokens** for the full tool list, ${(t.windowShare * 100).toFixed(1)} % of a ${fmt(m.window)}-token window (${markdownText(m.tokenizer)}${t.claude != null ? `; Claude: ${fmt(t.claude)}` : ""}).`);
  if (m.population) L.push("", `A typical MCP server costs ${fmt(m.population.median)} tokens (median of ${fmt(m.population.owners)} packages and remote hosts in HISTOR, one list each, ${markdownText(String(m.population.createdAt).slice(0, 10))}).`);
  L.push("", "| Server | Tools | Tokens | Descriptions | Input schemas | Rank among MCP servers |", "|---|---:|---:|---:|---:|---:|");
  for (const s of m.servers) {
    L.push(s.error ? `| ${markdownText(s.name)} | – | could not read: ${markdownText(s.error)} | | | |` : `| ${markdownText(s.name)} | ${fmt(s.tools)} | ${fmt(s.total)} | ${fmt(s.parts?.description)} | ${fmt(s.parts?.inputSchema)} | ${pct(s.percentile)} |`);
  }
  if (m.heaviestTools.length) {
    L.push("", "<details><summary>Heaviest tools</summary>", "", "| Tokens | Tool | Description | Schema |", "|---:|---|---:|---:|");
    for (const x of m.heaviestTools) L.push(`| ${fmt(x.total)} | ${markdownText(x.server)} › <code>${markdownText(x.name)}</code> | ${fmt(x.parts?.description)} | ${fmt(x.parts?.inputSchema)} |`);
    L.push("", "</details>");
  }
  if (m.money.length) {
    L.push("", "| Per 1,000 requests that send this list | Uncached | Cache kept warm | Cache rewritten every time |", "|---|---:|---:|---:|");
    for (const r of m.money) L.push(`| ${markdownText(r.model)} | ${usd(r.uncached)} | ${usd(r.cachedWarm)} | ${usd(r.cacheRewritten)} |`);
  }
  if (m.findings.length) {
    L.push("", `### Findings (${m.findings.length})`, "");
    for (const f of m.findings) L.push(`- **${markdownText(f.severity)}** <code>${markdownText(f.code)}</code> ${markdownText(f.server)}${f.tool ? ` › <code>${markdownText(f.tool)}</code>` : ""}: ${markdownText(f.message)}`);
  }
  return L.join("\n") + "\n";
}
