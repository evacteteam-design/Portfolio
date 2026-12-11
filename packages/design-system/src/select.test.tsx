import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { SelectControl, SelectField } from "./select.js";

describe("custom select", () => {
  it("preserves an empty required placeholder for form validation", () => {
    const markup = renderToStaticMarkup(
      <SelectField label="Team size" name="team" required defaultValue="">
        <option value="" disabled>Choose a size</option>
        <option value="small">Small</option>
      </SelectField>,
    );

    assert.match(markup, /<label[^>]*for="([^"]+)">Team size<\/label>/);
    assert.match(markup, /<select[^>]*name="team"[^>]*required/);
    assert.match(markup, /<option value="" disabled="" selected="">Choose a size<\/option>/);
    assert.match(markup, /role="combobox"[^>]*aria-required="true"/);
    assert.match(markup, />Choose a size<\/span>/);
  });

  it("accepts composed option text and numeric controlled values", () => {
    const markup = renderToStaticMarkup(
      <SelectControl aria-label="Rows" value={10}>
        <option value="">All {"rows"}</option>
        <option value={10}>10</option>
      </SelectControl>,
    );

    assert.match(markup, /<option value="">All rows<\/option>/);
    assert.match(markup, /<option value="10" selected="">10<\/option>/);
    assert.match(markup, /role="combobox"[^>]*aria-label="Rows"/);
    assert.match(markup, />10<\/span>/);
  });
});
