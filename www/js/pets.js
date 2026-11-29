// Pet catalog, original SVG art, levels and care.

// Rescue catalog. The first two are the starter choices.
export const CATALOG = [
  { id: 'biscuit', species: 'dog', name: 'Biscuit', breed: 'Golden Pup', fur: '#f2c27b', patch: '#d99a4e', ear: 'flop', story: 'A sunny pup who loves fetch.' },
  { id: 'mochi', species: 'cat', name: 'Mochi', breed: 'Snowy Kitten', fur: '#fbfbff', patch: '#f4c6dc', ear: 'point', story: 'A soft kitten who naps in sunbeams.' },
  { id: 'pepper', species: 'dog', name: 'Pepper', breed: 'Spotty Pup', fur: '#ffffff', patch: '#3b3b48', ear: 'flop', spots: true, story: 'Found shivering in the rain. Loves warm blankets.' },
  { id: 'ginger', species: 'cat', name: 'Ginger', breed: 'Orange Tabby', fur: '#f5a65b', patch: '#d97c2b', ear: 'point', stripes: true, story: 'Was hiding under a porch. Purrs very loudly.' },
  { id: 'cocoa', species: 'dog', name: 'Cocoa', breed: 'Chocolate Lab', fur: '#8a5a3c', patch: '#6b412a', ear: 'flop', story: 'Got lost at the park. Very good at sitting.' },
  { id: 'luna', species: 'cat', name: 'Luna', breed: 'Midnight Cat', fur: '#3d3a4f', patch: '#2a2838', ear: 'point', story: 'Lived in an alley. Has bright moon eyes.' },
  { id: 'peanut', species: 'dog', name: 'Peanut', breed: 'Tiny Corgi', fur: '#f0a35e', patch: '#ffffff', ear: 'up', story: 'Short legs, big heart. Waiting for a family.' },
  { id: 'misty', species: 'cat', name: 'Misty', breed: 'Gray Fluffball', fur: '#b8bcc8', patch: '#9599a8', ear: 'point', story: 'A shy cat who loves gentle brushing.' },
  { id: 'bubbles', species: 'dog', name: 'Bubbles', breed: 'Fluffy Poodle', fur: '#f7d7e6', patch: '#eab4cf', ear: 'flop', fluffy: true, story: 'Needs a bath and lots of love!' },
  { id: 'patches', species: 'cat', name: 'Patches', breed: 'Calico Cat', fur: '#ffffff', patch: '#e59a52', patch2: '#3b3b48', ear: 'point', spots: true, story: 'A clever calico who knows how to open doors.' },
  { id: 'scout', species: 'dog', name: 'Scout', breed: 'Husky Pup', fur: '#d6dbe6', patch: '#59607a', ear: 'up', mask: true, story: 'Runs fast and sings with howls.' },
  { id: 'nova', species: 'cat', name: 'Nova', breed: 'Lilac Siamese', fur: '#efe6f7', patch: '#8f7aa8', ear: 'point', mask: true, story: 'A sparkly-eyed kitty who loves to chat.' },
];
export const CATALOG_BY_ID = Object.fromEntries(CATALOG.map((p) => [p.id, p]));

export const MAX_LEVEL = 10;
export function xpForLevel(level) { return 40 + level * 20; } // XP needed to go from level -> level+1

// Accessories unlocked by level
export const LEVEL_REWARDS = {
  2: { key: 'collar', label: 'a shiny collar' },
  3: { key: 'bow', label: 'a pink bow' },
  4: { key: 'bandana', label: 'a blue bandana' },
  5: { key: 'star', label: 'a star tag' },
  6: { key: 'cape', label: 'a purple cape' },
  8: { key: 'crown', label: 'a royal crown' },
  10: { key: 'sparkle', label: 'super sparkles' },
};

export function rescueCost(rescuedCount) {
  // rescuedCount counts pets beyond the first
  return 30 + rescuedCount * 20;
}

export function makePet(catId, name) {
  const c = CATALOG_BY_ID[catId];
  return { id: catId + '-' + Date.now().toString(36), catId, name: name || c.name, level: 1, xp: 0, hunger: 80, happy: 80, clean: 80, lastTick: Date.now(), adoptedAt: Date.now() };
}

// Needs drift down slowly over real time (about 1 point every 20 minutes), never below 10.
export function tickPet(p, now = Date.now()) {
  const mins = (now - (p.lastTick || now)) / 60000;
  const drop = Math.floor(mins / 20);
  if (drop > 0) {
    p.hunger = Math.max(10, p.hunger - drop);
    p.happy = Math.max(10, p.happy - drop);
    p.clean = Math.max(10, p.clean - Math.floor(drop / 2));
    p.lastTick = now;
  }
}

export function mood(p) {
  const avg = (p.hunger + p.happy + p.clean) / 3;
  return avg >= 70 ? 'happy' : avg >= 40 ? 'ok' : 'sad';
}

// Returns array of levels gained
export function giveXP(p, amount) {
  const gained = [];
  if (p.level >= MAX_LEVEL) return gained;
  p.xp += amount;
  while (p.level < MAX_LEVEL && p.xp >= xpForLevel(p.level)) {
    p.xp -= xpForLevel(p.level);
    p.level++;
    gained.push(p.level);
  }
  if (p.level >= MAX_LEVEL) p.xp = 0;
  return gained;
}

// ---------- art ----------

export function petSVG(pet, { size = 200, mood: m = 'happy', anim = '' } = {}) {
  const c = CATALOG_BY_ID[pet.catId] || CATALOG[0];
  const lvl = pet.level || 1;
  const dog = c.species === 'dog';
  const fur = c.fur, patch = c.patch;
  const line = '#4a3a5c';
  const has = (k) => Object.entries(LEVEL_REWARDS).some(([l, r]) => lvl >= Number(l) && r.key === k);
  const eyeDark = c.id === 'luna' ? '#f5e663' : line;

  // Ears
  let ears;
  if (c.ear === 'flop') {
    ears = `<ellipse cx="58" cy="78" rx="20" ry="36" fill="${patch}" stroke="${line}" stroke-width="3" transform="rotate(20 58 78)"/>
            <ellipse cx="142" cy="78" rx="20" ry="36" fill="${patch}" stroke="${line}" stroke-width="3" transform="rotate(-20 142 78)"/>`;
  } else if (c.ear === 'up') {
    ears = `<path d="M52 72 L62 22 L92 56 Z" fill="${patch}" stroke="${line}" stroke-width="3" stroke-linejoin="round"/>
            <path d="M148 72 L138 22 L108 56 Z" fill="${patch}" stroke="${line}" stroke-width="3" stroke-linejoin="round"/>
            <path d="M62 62 L66 36 L82 56 Z" fill="#f7b6cf"/><path d="M138 62 L134 36 L118 56 Z" fill="#f7b6cf"/>`;
  } else {
    ears = `<path d="M50 78 L56 24 L94 54 Z" fill="${fur}" stroke="${line}" stroke-width="3" stroke-linejoin="round"/>
            <path d="M150 78 L144 24 L106 54 Z" fill="${fur}" stroke="${line}" stroke-width="3" stroke-linejoin="round"/>
            <path d="M60 64 L62 38 L82 56 Z" fill="#f7b6cf"/><path d="M140 64 L138 38 L118 56 Z" fill="#f7b6cf"/>`;
  }

  // Tail
  const tail = dog
    ? `<path class="tail" d="M150 160 Q182 140 176 112" fill="none" stroke="${patch}" stroke-width="12" stroke-linecap="round"/>`
    : `<path class="tail" d="M150 168 Q196 160 184 112 Q180 98 172 104" fill="none" stroke="${c.stripes ? patch : fur}" stroke-width="10" stroke-linecap="round"/>
       <path d="M150 168 Q196 160 184 112 Q180 98 172 104" fill="none" stroke="${line}" stroke-width="2" stroke-linecap="round" opacity=".35"/>`;

  // Cape behind body
  const cape = has('cape') ? `<path d="M68 128 L132 128 L150 196 L50 196 Z" fill="#b48ef0" stroke="${line}" stroke-width="2.5" stroke-linejoin="round"/>` : '';

  // Body
  const body = `<ellipse cx="100" cy="166" rx="50" ry="34" fill="${fur}" stroke="${line}" stroke-width="3"/>
    <ellipse cx="100" cy="172" rx="28" ry="20" fill="#ffffff" opacity="${fur === '#ffffff' || fur === '#fbfbff' ? 0 : .55}"/>
    <ellipse cx="74" cy="196" rx="14" ry="8" fill="${fur}" stroke="${line}" stroke-width="3"/>
    <ellipse cx="126" cy="196" rx="14" ry="8" fill="${fur}" stroke="${line}" stroke-width="3"/>`;

  // Head
  let markings = '';
  if (c.spots) markings += `<circle cx="70" cy="80" r="12" fill="${patch}"/><circle cx="132" cy="104" r="8" fill="${c.patch2 || patch}"/><circle cx="118" cy="66" r="7" fill="${c.patch2 || patch}"/>`;
  if (c.stripes) markings += `<path d="M88 52 Q100 60 112 52 M84 62 Q100 70 116 62" stroke="${patch}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  if (c.mask) markings += `<path d="M60 100 Q100 60 140 100 Q140 130 100 134 Q60 130 60 100 Z" fill="${dog ? '#ffffff' : patch}" opacity="${dog ? 1 : .55}"/>`;
  if (c.fluffy) markings += `<circle cx="100" cy="48" r="18" fill="${patch}"/><circle cx="84" cy="52" r="12" fill="${patch}"/><circle cx="116" cy="52" r="12" fill="${patch}"/>`;
  const head = `<ellipse cx="100" cy="96" rx="52" ry="46" fill="${fur}" stroke="${line}" stroke-width="3"/>`;

  // Face by mood
  let eyes, mouth;
  if (m === 'sad') {
    eyes = `<ellipse cx="80" cy="94" rx="6" ry="7" fill="${eyeDark}"/><ellipse cx="120" cy="94" rx="6" ry="7" fill="${eyeDark}"/>
            <path d="M68 86 L86 80 M132 86 L114 80" stroke="${line}" stroke-width="2.5" stroke-linecap="round"/>`;
    mouth = `<path d="M90 122 Q100 114 110 122" stroke="${line}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  } else if (m === 'joy') {
    eyes = `<path d="M72 96 Q80 86 88 96 M112 96 Q120 86 128 96" stroke="${line}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    mouth = `<path d="M86 114 Q100 134 114 114 Z" fill="#f47aa8" stroke="${line}" stroke-width="3" stroke-linejoin="round"/>`;
  } else {
    eyes = `<ellipse cx="80" cy="94" rx="8" ry="10" fill="${eyeDark}"/><ellipse cx="120" cy="94" rx="8" ry="10" fill="${eyeDark}"/>
            <circle cx="83" cy="90" r="3" fill="#fff"/><circle cx="123" cy="90" r="3" fill="#fff"/>`;
    mouth = m === 'ok'
      ? `<path d="M92 118 L108 118" stroke="${line}" stroke-width="3" stroke-linecap="round"/>`
      : `<path d="M88 114 Q94 122 100 114 Q106 122 112 114" stroke="${line}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  }
  const nose = dog
    ? `<ellipse cx="100" cy="108" rx="9" ry="6" fill="${line}"/>`
    : `<path d="M94 106 L106 106 L100 112 Z" fill="#f47aa8"/>`;
  const whiskers = dog ? '' : `<path d="M60 108 L80 110 M60 116 L80 114 M140 108 L120 110 M140 116 L120 114" stroke="${line}" stroke-width="2" stroke-linecap="round" opacity=".6"/>`;
  const blush = `<ellipse cx="68" cy="112" rx="8" ry="5" fill="#f7a8cb" opacity=".7"/><ellipse cx="132" cy="112" rx="8" ry="5" fill="#f7a8cb" opacity=".7"/>`;
  const tongue = dog && m === 'happy' ? `<path d="M96 118 Q100 130 104 118" fill="#f47aa8" stroke="${line}" stroke-width="2"/>` : '';

  // Accessories
  let acc = '';
  if (has('collar')) acc += `<path d="M64 132 Q100 148 136 132" stroke="#8fcdf2" stroke-width="9" fill="none" stroke-linecap="round"/>`;
  if (has('star')) acc += `<path d="M100 138 l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1 z" fill="#ffd45e" stroke="${line}" stroke-width="1.5"/>`;
  else if (has('collar')) acc += `<circle cx="100" cy="144" r="6" fill="#ffd45e" stroke="${line}" stroke-width="1.5"/>`;
  if (has('bandana') && !has('cape')) acc += `<path d="M70 134 L130 134 L100 160 Z" fill="#8fcdf2" stroke="${line}" stroke-width="2" stroke-linejoin="round" opacity=".95"/>`;
  if (has('bow')) acc += `<g transform="translate(${c.ear === 'flop' ? 128 : 124} ${c.ear === 'flop' ? 50 : 58}) rotate(15)"><path d="M0 0 L-16 -10 L-16 10 Z M0 0 L16 -10 L16 10 Z" fill="#f47aa8" stroke="${line}" stroke-width="2" stroke-linejoin="round"/><circle r="5" fill="#f7a8cb" stroke="${line}" stroke-width="2"/></g>`;
  if (has('crown')) acc += `<path d="M76 44 L80 22 L92 36 L100 16 L108 36 L120 22 L124 44 Z" fill="#ffd45e" stroke="${line}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="100" cy="34" r="3.5" fill="#f47aa8"/>`;
  if (has('sparkle')) acc += `<g class="sparkles" fill="#c8a8f0"><path d="M24 40 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z"/><path d="M176 60 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z"/><path d="M170 180 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z" fill="#8fcdf2"/></g>`;

  return `<svg class="pet ${anim}" viewBox="0 0 200 210" width="${size}" height="${size * 1.05}" role="img" aria-label="${pet.name} the ${c.breed}">
    <ellipse cx="100" cy="204" rx="64" ry="6" fill="#000" opacity=".08"/>
    ${cape}${tail}${body}${ears}${head}${markings}${eyes}${whiskers}${nose}${mouth}${tongue}${blush}${acc}
  </svg>`;
}

// Silhouette for locked rescue cards
export function silhouetteSVG(catId, size = 120) {
  const pet = { catId, level: 1, name: '?' };
  return petSVG(pet, { size }).replace('<svg class="pet ', '<svg class="pet silhouette ');
}
