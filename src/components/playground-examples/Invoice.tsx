"use client";

import { useState } from "react";
import { Badge, Button, Checkbox, RadioGroup, TextArea } from "@akhil-vanga/design-system";
import css from "./examples.module.css";

const lines = [
  { item: "Freight", agreed: 720, billed: 800 },
  { item: "Packing", agreed: 120, billed: 120 },
  { item: "Handling", agreed: 95, billed: 95 },
  { item: "Storage", agreed: 310, billed: 310 },
];
const money = (n: number) => "$" + n.toLocaleString("en-US");
const agreed = lines.reduce((sum, line) => sum + line.agreed, 0);
const billed = lines.reduce((sum, line) => sum + line.billed, 0);

export default function Invoice() {
  const [decision, choose] = useState("Query");
  const [note, write] = useState("");
  const [checked, confirm] = useState(false);
  const [saved, save] = useState(false);
  const approve = decision === "Approve";
  const noteLabel = approve ? "Why is the extra charge approved?" :
    decision === "Query" ? "Question for the supplier" : "Reason for the hold";
  const next = approve ? "Approve the full invoice, including the extra charge." :
    decision === "Query" ? "Ask for clarification before releasing payment." : "Pause payment for an internal review.";
  return <div className={css.screen}>
    <div className={css.row}>
      <h3>Invoice 1048</h3>
      <Badge tone="warning">{money(billed-agreed)} over contract</Badge>
    </div>
    {saved ? <>
      <h4>Review summary</h4>
      <dl>
        <div><dt>Invoice total</dt><dd>{money(billed)}</dd></div>
        <div><dt>Decision</dt><dd>{decision}</dd></div>
        <div><dt>{noteLabel}</dt><dd>{note}</dd></div>
      </dl>
      <p role="status">Preview complete. No message or payment was sent.</p>
      <Button variant="secondary" onClick={() => save(false)}>Edit review</Button>
    </> : <>
      <table className={css.costs}>
        <caption>Harbor Freight Services · USD</caption>
        <thead><tr><th>Charge</th><th>Contract</th><th>Invoice</th></tr></thead>
        <tbody>{lines.map(line => <tr key={line.item} data-flag={line.billed !== line.agreed}>
          <th scope="row">{line.item}</th><td>{money(line.agreed)}</td><td>{money(line.billed)}</td>
        </tr>)}</tbody>
        <tfoot><tr><th>Total</th><td>{money(agreed)}</td><td>{money(billed)}</td></tr></tfoot>
      </table>
      <RadioGroup layout="adaptive" name="invoice-decision" legend="Decision"
        options={["Query", "Hold", "Approve"].map(label => ({label, value:label}))}
        value={decision} onChange={v => {choose(v); confirm(false); write("");}} />
      <p>{next}</p>
      <TextArea label={noteLabel} rows={2} required value={note}
        placeholder={decision === "Query" ? "What accounts for the extra $80 in freight?" : ""}
        onChange={e => {write(e.target.value); confirm(false);}} />
      <Checkbox checked={checked} label={approve ? "I authorize the $80 difference" : "I checked the freight charge against the contract"}
        onChange={e => confirm(e.target.checked)} />
      <Button disabled={!checked || !note.trim()} onClick={() => save(true)}>Save review</Button>
    </>}
  </div>;
}
