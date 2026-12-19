/** Scale the touch stick continuously outside the centre dead zone. */
export function stickAmount(radius: number) {
  const distance = Math.min(1, Math.max(0, (radius - .12) / .88));
  return distance * (.62 + .38 * distance);
}

/** Integrate exponential acceleration analytically, including the distance travelled
 * within a frame. This keeps a tap consistent at 30, 60 and 120 Hz. */
export function glideAxis(start: number, target: number, dt: number, rate: number) {
  const decay = Math.exp(-rate * dt);
  return {
    velocity: target + (start - target) * decay,
    distance: target * dt + (start - target) * (1 - decay) / rate,
  };
}

export function shortestTurn(delta: number) {
  return Math.atan2(Math.sin(delta), Math.cos(delta));
}
