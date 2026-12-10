const springs = {
  snappy: { response: 0.3, damping: 1 },
  smooth: { response: 0.42, damping: 1 },
  bouncy: { response: 0.4, damping: 0.78 },
  gentle: { response: 0.55, damping: 0.9 },
};

function position(t, response, damping) {
  const omega = (2 * Math.PI) / response;
  if (damping >= 1) return 1 - (1 + omega * t) * Math.exp(-omega * t);
  const wd = omega * Math.sqrt(1 - damping * damping);
  const decay = Math.exp(-damping * omega * t);
  return 1 - decay * (Math.cos(wd * t) + ((damping * omega) / wd) * Math.sin(wd * t));
}

function settle(response, damping) {
  for (let t = 0.05; t < 3; t += 0.005) {
    let settled = true;
    for (let s = t; s < t + 0.3; s += 0.01) {
      if (Math.abs(position(s, response, damping) - 1) > 0.002) {
        settled = false;
        break;
      }
    }
    if (settled) return t;
  }
  return 3;
}

const lines = [];
for (const [name, { response, damping }] of Object.entries(springs)) {
  const duration = settle(response, damping);
  const steps = 40;
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const value = i === steps ? 1 : position((duration * i) / steps, response, damping);
    points.push(Number(value.toFixed(4)));
  }
  lines.push(`  --ease-spring-${name}: linear(${points.join(', ')});`);
  lines.push(`  --duration-spring-${name}: ${Math.round(duration * 1000)}ms;`);
}
console.log(lines.join('\n'));
