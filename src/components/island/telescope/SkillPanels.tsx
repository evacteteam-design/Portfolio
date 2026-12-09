"use client";

import Link from "next/link";
import { Dialog } from "../hud/Dialog";
import type { Skill, SkillGroup } from "@/lib/island/skills/skills";
import styles from "./telescope.module.css";

/** The skill you tapped: what it is, which project used it, and where to read more. */
export function SkillCard({ group, skill, onClose }: { group: SkillGroup; skill: Skill; onClose: () => void }) {
  return <Dialog label={group.name.toUpperCase()} title={skill.name} titleId="sky-card-title" onClose={onClose}>
    <p className={styles.note}>{skill.note}</p>
    {group.link && <Link className={`av-button av-button--primary av-button--lg ${styles.cardLink}`} href={group.link.href}>{group.link.label}</Link>}
  </Dialog>;
}

/** The same skills as plain text, for anyone who prefers a list or cannot use the 3D sky. */
export function SkillList({ groups, found }: { groups: SkillGroup[]; found: ReadonlySet<string> }) {
  return <div className={styles.list}>
    {groups.map((group) => <section key={group.id} aria-labelledby={`skills-${group.id}`} className={styles.listGroup}>
      <h2 id={`skills-${group.id}`}>
        {group.name}
        <span>{group.tagline}{found.has(group.id) ? " · found in the sky" : ""}</span>
      </h2>
      <ul>
        {group.skills.map((skill) => <li key={skill.id}>
          <h3>{skill.name}</h3>
          <p>{skill.note}</p>
        </li>)}
      </ul>
      {group.link && <Link className={`av-button av-button--primary av-button--lg ${styles.cardLink}`} href={group.link.href}>{group.link.label}</Link>}
    </section>)}
  </div>;
}
