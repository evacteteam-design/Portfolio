import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeUXArchitecture } from "./ux-architect";

test("replaces em dashes in generated copy with commas", () => {
  const normalized = normalizeUXArchitecture({
    quickAnswer: {
      answer: "Check the evidence \u2014 then decide.",
      steps: [],
    },
    projectTitle: "Invoice review",
  });
  const output = JSON.stringify(normalized);

  assert.equal(output.includes("\u2014"), false);
  assert.equal(output.includes("Check the evidence, then decide."), true);
});
