export function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function uniqueNear(correct, need, min) {
  const set = new Set([correct]);
  let spread = 1;
  while (set.size < need + 1 && spread < 50) {
    [correct - spread, correct + spread].forEach((v) => {
      if (v >= min && set.size < need + 1) set.add(v);
    });
    spread++;
  }
  return shuffle(Array.from(set));
}
