// Bound physical pixel counts independently of the reported device name.
const pixelRatioFor = (w, h) => Math.min(devicePixelRatio, 2, Math.sqrt((QUALITY.high ? 1_900_000 : 1_050_000) / (w * h)));
const motion = { until: 0, active: false, pixels: 960000, samples: 0, total: 0 };

function motionQuality(t, moving, interval) {
  // Only consecutive interactive frames count. Idle time, film and camera
  // transitions should not depress the resolution of the next orbit.
  const eligible = QUALITY.high && !FILM.on && !COMPARE.on && view.mode !== 'plan' && !view.underlay;
  const interactive = eligible && (moving || (ptr.down && ptr.moved && dirty));
  if (interactive) {
    motion.until = t + 130;
    if (motion.active && interval > 0 && interval < .2) {
      motion.total += interval;
      if (++motion.samples === 24) {
        const mean = motion.total / motion.samples;
        if (mean > .032) motion.pixels = Math.max(440000, Math.round(motion.pixels * .72));
        else if (mean < .021) motion.pixels = Math.min(960000, Math.round(motion.pixels * 1.2));
        motion.samples = motion.total = 0;
      }
    }
  } else {
    motion.samples = motion.total = 0;
    if (!eligible) motion.until = 0;
  }
  const fast = eligible && t < motion.until;
  if (motion.active && !fast) markDirty();
  motion.active = fast;
  return fast;
}
