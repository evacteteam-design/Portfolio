/** Consume a short, frame-rate-independent portion of the pending mouse movement. */
export function cameraLookStep(pending: number, delta: number, reducedMotion: boolean) {
  if (reducedMotion || Math.abs(pending) < 0.001) return pending;
  return pending * (1 - Math.exp(-20 * Math.min(delta, 0.05)));
}
