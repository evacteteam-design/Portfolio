"use client";

import { useState } from "react";
import { Button, LineChart, Progress, QuantityStepper, SelectField } from "@akhil-vanga/design-system";
import css from "./examples.module.css";

const queue = ["Mon", "Tue", "Wed", "Thu", "Fri"].map((label,i) => ({label, value:[13,15,9,21,16][i]}));
const team = [
  {name:"Taylor", open: [6, 4, 8, 7, 5]},
  {name:"Ari", open: [4, 3, 6, 2, 3]},
  {name:"Sam", open: [1, 4, 3, 0, 1]},
  {name:"Lee", open: [9, 8, 10, 6, 8]},
];

export default function Workload() {
  const [day, setDay] = useState(3);
  const [person, setPerson] = useState(0);
  const [count, setCount] = useState(1);
  const [assigned, setAssigned] = useState(false);
  const tickets = queue[day].value;
  const member = team[person];
  const capacity = member.open[day];
  const remaining = tickets - count;
  const available = capacity - count;
  return <div className={css.screen}>
    <h3>Plan support coverage</h3>
    <LineChart title="Unassigned tickets by day" selectedIndex={day}
      data={queue.map((d,i) => assigned && i === day ? {...d, value:remaining} : d)}
      onSelect={assigned ? undefined : i => {if (day !== i) {setDay(i); setCount(1);}}} />
    {assigned ? <>
      <h4>{queue[day].label} · {remaining} still unassigned</h4>
      <p role="status">In this preview, {member.name} takes {count} of {tickets} tickets
        and has room for {available} more.</p>
      <Button variant="secondary" onClick={() => setAssigned(false)}>Edit assignment</Button>
    </> : <>
      <div className={css.rule}>
        <strong aria-live="polite">{queue[day].label} · {tickets} tickets to cover</strong>
      </div>
      <SelectField label="Assign to" value={String(person)}
        onChange={e => {setPerson(Number(e.target.value)); setCount(1);}}>
        {team.map((m,i) => <option key={m.name} value={i} disabled={!m.open[day]}>
          {m.name} · {m.open[day] ? m.open[day] + " available" : "At capacity"}
        </option>)}
      </SelectField>
      {capacity ? <>
        <div className={css.row}>
          <strong>Tickets to assign</strong>
          <QuantityStepper label="ticket" min={1} max={Math.min(tickets,capacity)} value={count} onChange={setCount}/>
        </div>
        <div role="status">
          <Progress label="Tickets covered" value={count} max={tickets} />
          <p>{remaining} left in the queue. {member.name} can take {available} more.</p>
        </div>
        <Button onClick={() => setAssigned(true)}>Assign {count} {count===1 ? "ticket" : "tickets"}</Button>
      </> : <p role="status">{member.name} is at capacity. Choose another teammate.</p>}
    </>}
  </div>;
}
