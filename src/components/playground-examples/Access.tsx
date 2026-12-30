"use client";

import { useState } from "react";
import { Badge, Button, Checkbox, RadioGroup, SelectField } from "@akhil-vanga/design-system";
import css from "./examples.module.css";

const requests = [
  {name:"Maya Chen",team:"Finance",resource:"Vendor invoices",reason:"Check invoice totals for this month’s close.",role:"Viewer"},
  {name:"Jordan Lee",team:"Support",resource:"Help center",reason:"Update the returns policy and fix broken links.",role:"Editor"},
  {name:"Priya Shah",team:"Design",resource:"Research notes",reason:"Read the interview notes before the design review.",role:"Viewer"},
];

export default function Access() {
  const [index, choose] = useState(0);
  const [role, selectRole] = useState(requests[0].role);
  const [checked, confirm] = useState(false);
  const [result, decide] = useState("");
  const request = requests[index];
  const elevated = request.role === "Viewer" && role === "Editor";
  return <div className={css.screen}>
    <div className={css.row}><h3>Review access</h3><Badge tone="brand">{request.team}</Badge></div>
    {result ? <>
      <h4>{result}</h4>
      <dl>
        <div><dt>Requester</dt><dd>{request.name}</dd></div>
        <div><dt>Resource</dt><dd>{request.resource}</dd></div>
        <div><dt>Access</dt><dd>{checked && result === "Access approved" ? role : "None"}</dd></div>
      </dl>
      <p role="status">No permissions changed outside this preview.</p>
      <Button variant="secondary" onClick={() => decide("")}>Edit decision</Button>
    </> : <>
      <SelectField label="Pending requests" value={String(index)} onChange={e => {
        const i = Number(e.target.value);
        choose(i); selectRole(requests[i].role); confirm(false);
      }}>
        {requests.map((r,i) => <option value={i} key={r.name}>{r.name} · {r.resource}</option>)}
      </SelectField>
      <div><strong>{request.name} requested {request.role.toLowerCase()} access</strong><p>{request.reason}</p></div>
      <RadioGroup layout="adaptive" legend="Role to grant" name="access-role" value={role}
        options={["Viewer","Editor"].map(value => ({value,label:value}))}
        onChange={v => {selectRole(v); confirm(false);}}/>
      <div className={css.notice} role="status">
        <strong>{request.resource}</strong>
        <p>{role==="Viewer" ? "Can read existing content. Can’t edit, delete or share it." :
          "Can read, create and edit content. Can’t delete it or manage access."}</p>
        {elevated && <strong className={css.caution}>Editing exceeds the request. Choose Viewer or decline the request.</strong>}
        {role==="Viewer" && request.role==="Editor" && <strong className={css.caution}>Read-only access won’t allow the requested edits.</strong>}
      </div>
      <Checkbox disabled={elevated} checked={checked} onChange={e => confirm(e.target.checked)}
        label="I checked the role and resource" />
      <div className={css.actions}>
        <Button disabled={elevated || !checked} onClick={() => decide("Access approved")}>Grant access</Button>
        <Button variant="secondary" onClick={() => decide("Request declined")}>Decline</Button>
      </div>
    </>}
  </div>;
}
