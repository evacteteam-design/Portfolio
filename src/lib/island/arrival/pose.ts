import { ease } from "./frame";

// The sleeve, forearm, torso and face turn about independent pivots.
// Rotate the shoulder first and let the forearm follow with a short delay.
export function bindPose(actor: HTMLElement) {
  const joint = (name: string) => actor.querySelector<SVGGElement>(`[data-joint="${name}"]`)!;
  const spine = joint("spine"),
    head = joint("head"),
    eyes = joint("eyes"),
    arm = joint("arm"),
    shoulder = joint("shoulder"),
    elbow = joint("elbow"),
    palm = joint("palm"),
    relaxed = joint("relaxed"),
    hello = joint("hello"),
    front = joint("front"),
    back = joint("back"),
    rearHead = joint("rearHead"),
    rearTorso = joint("rearTorso"),
    rear = [0, 1].map((i) => ({
      hip: joint("heel" + i),
      shoe: joint("shoe" + i),
      sole: joint("sole" + i),
      arm: joint("rearArm" + i),
      elbow: joint("rearElbow" + i),
      hand: joint("wrist" + i),
    })),
    still = joint("still"),
    stride = joint("stride"),
    legs = [joint("leg0"), joint("leg1")];
  const set = (part: SVGGElement, pose: string) => part.setAttribute("transform", pose);
  return (time: number, age: number, step = 0, walking = false, away = false) => {
    back.setAttribute("display", away ? "inline" : "none");
    front.setAttribute("display", away ? "none" : "inline");
    if (away) {
      // Looking uphill foreshortens the stride. Alternate planted heels with
      // a flash of sole as each foot lifts and the opposite arm swings back.
      const sway = walking ? Math.sin(step) : 0;
      const rise = walking ? -4 * Math.cos(step) ** 2 : 1.3 * Math.sin(2.45 * time);
      set(rearTorso, `translate(${3 * sway} ${rise}) rotate(${2.2 * sway} 114 190)`);
      set(rearHead, `rotate(${-2.9 * sway + 1.3 * Math.sin(1.8 * time)} 116 109)`);
      rear.forEach(({ hip, shoe, sole, arm, elbow, hand }, i) => {
        const side = i === 0 ? -1 : 1;
        const swing = side * sway;
        const lift = walking ? Math.max(0, side * Math.cos(step)) ** 2 : 0;
        const height = 1 + 0.09 * swing - 0.21 * lift;
        set(
          hip,
          `translate(${114 + side * 20 + 2 * sway} 201) scale(1 ${height}) rotate(${side * 2 + 3 * sway})`,
        );
        set(shoe, `translate(${-1 - 4 * lift} 61) rotate(${-9 * lift})`);
        set(sole, `translate(0 28) scale(1 ${0.45 + 1.2 * lift}) translate(0 -28)`);
        const reach = 1 - 0.14 * swing;
        set(
          arm,
          `translate(${114 + side * 40} 136) rotate(${-side * (6 + 5 * swing) + 8 * sway}) scale(1 ${reach})`,
        );
        set(elbow, `translate(-4 33) rotate(${-7 - 13 * swing})`);
        set(hand, `translate(-1 29) rotate(${7 + 12 * swing})`);
      });
      return;
    }
    still.setAttribute("opacity", walking ? "0" : "1");
    stride.setAttribute("opacity", walking ? "1" : "0");
    const swing = walking ? Math.sin(step) : 0;
    if (walking)
      legs.forEach((leg, i) => {
        const side = i === 0 ? -1 : 1;
        set(
          leg,
          `translate(${115 + side * 19} ${201 + Math.min(0, Math.cos(step) * side * 13)}) rotate(${side * swing * 25})`,
        );
      });
    set(arm, `rotate(${-24 * swing} 150 133)`);
    const raise = (a: number) => ease(0.45, 1.03, a) * (1 - ease(3.7, 4.4, a));
    const wave = walking ? 0 : raise(age),
      follow = raise(age - 0.085);
    const breathe = Math.sin(time * 2.75) - Math.abs(swing) * 5;
    const flap = Math.sin((age - 1.03) * 9.7);
    const look = 1 - ease(2.45, 4.65, age);
    const loop = time % 5.34;
    const blink = Math.min(1, Math.abs(loop - 1.18) * 13, Math.abs(loop - 4.23) * 13);
    set(spine, `translate(0 ${breathe - 1.28 * wave}) rotate(${1.1 * breathe + 3 * wave} 114 202)`);
    set(shoulder, `rotate(${-89 + 17 * swing + wave * (86 + 4.7 * flap) + 1.72 * breathe} 91 131)`);
    set(elbow, `rotate(${-36 + follow * (33 + 11.6 * Math.sin((age - 1.11) * 9.7))} 59 113)`);
    const spread = ease(0.23, 0.54, follow);
    palm.setAttribute("opacity", String(spread));
    relaxed.setAttribute("opacity", String(1 - spread));
    set(
      palm,
      `rotate(${5.5 * follow * Math.sin((age - 1.16) * 9.7)} 44 91) translate(44 91) scale(${0.53 + 0.43 * spread}) translate(-44 -91)`,
    );
    set(head, `rotate(${1.05 * breathe + 7 * wave + 2 * Math.cos(time * 2.24)} 118 113)`);
    set(
      eyes,
      `translate(${1 - look * 4} ${79 + look * 1.25}) scale(1 ${0.11 + 0.89 * blink}) translate(0 -79)`,
    );
    const pop = walking ? 0 : ease(1.01, 1.26, age) * (1 - ease(3.17, 3.52, age));
    hello.setAttribute("opacity", String(pop));
    set(hello, `translate(34 53) scale(${0.68 + pop * 0.19 + flap * 0.059}) translate(-34 -53)`);
  };
}
