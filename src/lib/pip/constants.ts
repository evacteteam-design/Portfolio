export const EARTH_RADIUS = 100;
export const ORBIT_HEIGHT = 12.5;
export const ORBIT_RADIUS = EARTH_RADIUS + ORBIT_HEIGHT;

export const INK_COLOR = "#2c1b5e";
export const PIP_PINK = "#ff9ec9";

export const FLIGHT = {
  cruiseSpeed: 17,
  boostMultiplier: 2.6,
  accel: 24,
  drag: 0.85,
  grip: 3.2,
  turnRate: 1.55,
  zoomMin: 0.5,
  zoomMax: 2.4,
} as const;
