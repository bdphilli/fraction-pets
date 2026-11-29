// SVG fraction models: pies and bars, static or interactive (tap or drag to shade).

const FILL = ['#c8a8f0', '#f7a8cb', '#8fcdf2'];

function piePath(cx, cy, r, a0, a1) {
  const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
  const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${cx},${cy} L${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z`;
}

export function pieSVG(n, d, { size = 120, color = 0, shaded = null } = {}) {
  const r = size / 2 - 4, c = size / 2;
  let parts = '';
  if (d === 1) {
    const on = shaded ? shaded[0] : n >= 1;
    parts = `<circle class="part ${on ? 'on' : ''}" data-i="0" cx="${c}" cy="${c}" r="${r}" fill="${on ? FILL[color] : '#fff'}" />`;
  } else {
    for (let i = 0; i < d; i++) {
      const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / d;
      const a1 = -Math.PI / 2 + ((i + 1) * 2 * Math.PI) / d;
      const on = shaded ? shaded[i] : i < n;
      parts += `<path class="part ${on ? 'on' : ''}" data-i="${i}" d="${piePath(c, c, r, a0, a1)}" fill="${on ? FILL[color] : '#fff'}" />`;
    }
  }
  return `<svg class="model pie" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-label="${n} out of ${d} parts shaded">${parts}</svg>`;
}

export function barSVG(n, d, { width = 260, height = 56, color = 0, shaded = null } = {}) {
  const w = (width - 8) / d;
  let parts = '';
  for (let i = 0; i < d; i++) {
    const on = shaded ? shaded[i] : i < n;
    parts += `<rect class="part ${on ? 'on' : ''}" data-i="${i}" x="${4 + i * w}" y="4" width="${w}" height="${height - 8}" rx="${d > 12 ? 2 : 6}" fill="${on ? FILL[color] : '#fff'}" />`;
  }
  return `<svg class="model bar" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-label="${n} out of ${d} parts shaded">${parts}</svg>`;
}

// Several whole pies for improper fractions, e.g. 7/4 -> two pies.
export function multiPieSVG(n, d, opts = {}) {
  const wholes = Math.max(1, Math.ceil(n / d));
  let out = '';
  for (let k = 0; k < wholes; k++) {
    const here = Math.max(0, Math.min(d, n - k * d));
    out += pieSVG(here, d, opts);
  }
  return `<span class="multi">${out}</span>`;
}

// Interactive model. Drag a finger across parts to paint them; tap to toggle.
// Returns { el, getCount() }.
export function shadeModel(kind, d, { color = 0, onChange } = {}) {
  const shaded = Array(d).fill(false);
  const wrap = document.createElement('div');
  wrap.className = `shade-wrap ${kind}`;
  const render = () => {
    wrap.innerHTML = kind === 'pie'
      ? pieSVG(0, d, { size: 240, color, shaded })
      : barSVG(0, d, { width: 520, height: 110, color, shaded });
  };
  render();

  let painting = null; // true = shading, false = erasing
  const partAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    if (!el || !wrap.contains(el) || !el.classList.contains('part')) return -1;
    return Number(el.dataset.i);
  };
  const apply = (i) => {
    if (i < 0 || shaded[i] === painting) return;
    shaded[i] = painting;
    const el = wrap.querySelector(`.part[data-i="${i}"]`);
    el.setAttribute('fill', painting ? FILL[color] : '#fff');
    el.classList.toggle('on', painting);
    el.classList.add('pop');
    setTimeout(() => el.classList.remove('pop'), 180);
    onChange && onChange(shaded.filter(Boolean).length);
  };
  wrap.addEventListener('pointerdown', (e) => {
    const i = partAt(e.clientX, e.clientY);
    if (i < 0) return;
    e.preventDefault();
    painting = !shaded[i];
    apply(i);
  });
  wrap.addEventListener('pointermove', (e) => {
    if (painting === null) return;
    apply(partAt(e.clientX, e.clientY));
  });
  const stop = () => { painting = null; };
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);

  return {
    el: wrap,
    getCount: () => shaded.filter(Boolean).length,
    reset: () => { shaded.fill(false); render(); onChange && onChange(0); },
  };
}
