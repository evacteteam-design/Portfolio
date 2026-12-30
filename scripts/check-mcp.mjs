import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const library = JSON.parse(readFileSync("src/lib/component-registry.json", "utf8"));
let id = 0;
async function rpc(method, params = {}) {
  const response = await fetch("http://127.0.0.1:6016/mcp", {
    method: "POST",
    headers: { accept: "application/json, text/event-stream", "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }),
    signal: AbortSignal.timeout(60000),
  });
  assert.ok(response.ok, "Start npm run storybook first.");
  const raw = await response.text();
  const msg = JSON.parse(
    raw
      .split("\n")
      .find((line) => line.startsWith("data: "))
      ?.slice(6) ?? raw,
  );
  assert.ok(msg.result && !msg.result.isError, JSON.stringify(msg.error ?? msg.result?.content));
  return msg.result;
}
async function docs(name, args = {}) {
  return (await rpc("tools/call", { name, arguments: args })).content.map((c) => c.text).join("\n");
}
const { tools } = await rpc("tools/list");
const list = await docs("docs-list");
for (const name of Object.keys(library)) assert.ok(list.includes("- " + name + " ("), "Not listed: " + name);
for (const name of ["ComboboxField", "Button", "LineChart"]) {
  const entry = library[name];
  const doc = await docs("docs-show", { id: ("library-" + entry.section + "-" + name).toLowerCase() });
  assert.ok(doc.includes(entry.description) && doc.includes("## Props") && doc.includes("Story ID:"), name);
  const source = await docs("docs-show-story", { storyId: doc.match(/Story ID: ([\w-]+)/)[1] });
  assert.ok(source.includes(name));
}
console.log(
  tools.length +
    " MCP tools. " +
    Object.keys(library).length +
    " components listed. Verified guidance, props and example code for ComboboxField, Button and LineChart.",
);
