"use client";

import Link from "next/link";
import { Dialog } from "../hud/Dialog";
import type { PanelContent } from "@/lib/island/house/house-content";
import styles from "../island.module.css";

/**
 * An accessible dialog for one interactive object. Focus moves to the close button when it opens,
 * Escape closes it, Tab stays inside it, and focus goes back to the page when it closes.
 */
export function HousePanel({ content, onClose }: { content: PanelContent; onClose: () => void }) {
  return <Dialog title={content.title} titleId="house-panel-title" onClose={onClose}>
      {content.intro && <p className={styles.panelIntro}>{content.intro}</p>}
      <div className={styles.panelBody}>
        {content.items.map((item) => <section key={item.heading} className={styles.panelItem}>
          <h3>{item.heading}</h3>
          {item.meta && item.meta.length > 0 && <ul className={styles.panelMeta} aria-label="Details">
            {item.meta.map((entry) => <li key={entry}>{entry}</li>)}
          </ul>}
          <p>{item.body}</p>
          {item.link && <Link href={item.link.href} className={styles.studyLink}>{item.link.label} <span aria-hidden="true">→</span></Link>}
        </section>)}
      </div>
      {content.links.length > 0 && <nav className={styles.panelLinks} aria-label="Related pages">
        {content.links.map((link) => <Link key={link.href} href={link.href} className="av-button av-button--primary av-button--lg">{link.label}</Link>)}
      </nav>}
      {content.note && <p className={styles.panelNote}>{content.note}</p>}
  </Dialog>;
}
