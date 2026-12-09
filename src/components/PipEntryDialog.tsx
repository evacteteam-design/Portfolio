"use client";

import { Button, Modal } from "@akhil-vanga/design-system";
import { ArrowRight } from "lucide-react";
import { INVITATION_IMAGE } from "@/lib/island/assets";
import styles from "./pip-entry.module.css";

type Props = {
  open: boolean;
  onClose: () => void;
  onEnter: () => void;
};

export function PipEntryDialog({ open, onClose, onEnter }: Props) {
  return <div className={styles.entry} onKeyDown={(event) => {
    if (open && event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }
  }}>
    <Modal open={open} onClose={onClose} title="Drift" actions={<>
      <Button type="button" variant="secondary" onClick={onClose}>Stay here</Button>
      <Button type="button" onClick={onEnter}>Visit the island <ArrowRight size={16} aria-hidden="true" /></Button>
    </>}>
      {open && <div aria-hidden="true" className={styles.preview} style={{ backgroundImage: `url("${INVITATION_IMAGE}")` }} />}
      <div className={styles.copy}>
        <p className={styles.label}>Interactive portfolio</p>
        <p>Come ashore for a different kind of portfolio. Open a case study in my cottage, aim the telescope at a skill constellation, or uncork an after-hours note on the beach.</p>
        <p className={styles.note}>The island may take a few seconds to load. Sound starts off.</p>
      </div>
    </Modal>
  </div>;
}
