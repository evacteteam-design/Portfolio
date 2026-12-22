"use client";

import { Button, Modal } from "@akhil-vanga/design-system";
import { ArrowRight } from "lucide-react";
import { ARRIVAL_ART } from "@/lib/island/assets";
import styles from "./drift-entry.module.css";

type Props = {
  open: boolean;
  onClose: () => void;
  onEnter: () => void;
};

export function DriftEntryDialog({ open, onClose, onEnter }: Props) {
  return <div className={styles.entry} onKeyDown={(event) => {
    if (open && event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }
  }}>
    <Modal open={open} onClose={onClose} title="Drift" actions={<>
      <Button type="button" variant="secondary" onClick={onClose}>Stay here</Button>
      <Button type="button" onClick={onEnter}>Explore Drift <ArrowRight size={16} aria-hidden="true" /></Button>
    </>}>
      {open && <div aria-hidden="true" className={styles.preview} style={{ backgroundImage: `url("${ARRIVAL_ART.haven}")` }} />}
      <div className={styles.copy}>
        <p>How would you help a pilot compare two trips? Try two design decisions from my work, see why I chose each layout, then explore the island at your own pace.</p>
        <p className={styles.note}>The sail takes about 34 seconds. You can skip straight to the island.</p>
      </div>
    </Modal>
  </div>;
}
