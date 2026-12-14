import { tweenPose, POSES } from './humans.js';
import { ease } from './tween.js';

// Stage directions for the 3D cast. All built on tweens, so beats stay skippable and replayable.

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function place(person, [x, z], yaw = 0) {
  person.visible = true;
  person.position.set(x, 0, z);
  person.rotation.y = yaw;
}

export function turnTo(c, person, yaw, dur = 0.35, opts = {}) {
  let from;
  return c.tweens.add({
    ch: 'yaw-' + person.uuid, dur, delay: opts.delay || 0, ease: ease.inOut,
    update(k) {
      if (from === undefined) from = person.rotation.y;
      person.rotation.y = from + wrap(yaw - from) * k;
    },
    done: opts.done,
  });
}

export const headingTo = (from, [x, z]) => Math.atan2(x - from.x, z - from.z);

// Walk in a straight line. speed in m/s. Optional `face` = yaw to turn to on arrival.
export function walkTo(c, person, to, { speed = 1.3, delay = 0, face, done } = {}) {
  let from, dur = 0;
  const a = person.userData.anim;
  const start = () => {
    from = person.position.clone();
    dur = Math.max(0.3, Math.hypot(to[0] - from.x, to[1] - from.z) / speed);
    turnTo(c, person, headingTo(from, to), 0.25);
  };
  // The move tween needs its duration up front, so start it in a zero-length tween.
  return c.tweens.add({
    dur: 0, delay, ch: 'walkstart-' + person.uuid,
    done() {
      start();
      a.walkSpeed = speed / 1.3;
      c.tweens.add({
        ch: 'move-' + person.uuid, dur, ease: ease.linear,
        update(k) {
          person.position.x = from.x + (to[0] - from.x) * k;
          person.position.z = from.z + (to[1] - from.z) * k;
          const ramp = 0.25 / dur;
          a.walk = Math.min(1, k / ramp, (1 - k) / ramp);
        },
        done() {
          a.walk = 0;
          if (face !== undefined) turnTo(c, person, face, 0.35);
          done?.();
        },
      });
    },
  });
}

export function pose(c, person, name, dur = 0.4, opts = {}) {
  return tweenPose(c.tweens, person, POSES[name], dur, { ease: ease.inOut, ...opts });
}
