"use client";

import { Button, Modal } from "@akhil-vanga/design-system";
import { ArrowRight } from "lucide-react";
import { TWILIGHT_COVER } from "@/lib/island/assets";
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
      {open && <div aria-hidden="true" className={styles.preview} style={{ backgroundImage: `url("${TWILIGHT_COVER}")` }} />}
      <div className={styles.copy}>
        <p>Explore my case studies in the cottage, find my design skills in the stars, or take a quiet moment on the pier.</p>
        <p className={styles.note}>Music begins when you set sail. You can mute it anytime.</p>
      </div>
    </Modal>
  </div>;
}
