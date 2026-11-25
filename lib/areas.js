// Area scoring for the tier recommendation.
// Each area turns a group of answers into a level from 1 to 3, matching what Tiers 1 to 3 include in the process deck.
// Page count is deliberately left out. Size never changes the tier.
// The point values and thresholds are starting points to tune against real projects.

const has = (v, x) => Array.isArray(v) && v.includes(x);
const listWords = (items) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

// points needed to reach level 2 and level 3
const THRESHOLDS = {
  creative: [2, 5],
  discovery: [2, 5],
  build: [2, 7],
  care: [2, 5],
};

const level = (key, points) => (points >= THRESHOLDS[key][1] ? 3 : points >= THRESHOLDS[key][0] ? 2 : 1);

function creative(a) {
  let p = 0;
  const r = [];
  if (a.qd === 'standout') {
    p += 4;
    r.push('They want a standout experience people remember.');
  } else if (a.qd === 'tailored') {
    p += 2;
    r.push('They want a custom look built around their brand.');
  } else if (a.qd === 'clean') {
    r.push('They want a clean site built on proven patterns.');
  }
  if (a.q16 === 'core') {
    p += 2;
    r.push('They want motion to be a signature of the experience.');
  } else if (a.q16 === 'nice') {
    p += 1;
    r.push('They want animated moments beyond our standard interactions.');
  } else if (a.q16 === 'minimal') {
    r.push('Our standard interactions are enough for them.');
  }
  if (has(a.q17, 'illustration') || has(a.q17, 'icons')) {
    p += 1;
    r.push('They need new illustration or iconography.');
  }
  if (a.q14 === 'outdated' || a.q14 === 'none') {
    p += 1;
    r.push('Brand guidelines are outdated or missing, so direction carries more of the brand work.');
  }
  return { key: 'creative', name: 'Creative', measures: 'How distinctive the work needs to be', points: p, reasons: r };
}

function discovery(a) {
  let p = 0;
  const r = [];
  if (a.q5 === 'none') {
    p += 2;
    r.push('There is no research on their audiences.');
  } else if (a.q5 === 'analytics') {
    p += 1;
    r.push('They have analytics but no audience research.');
  } else if (a.q5 === 'older') {
    p += 1;
    r.push('Their audience research is older or partial.');
  } else if (a.q5 === 'recent') {
    r.push('Recent audience research exists to start from.');
  }
  if (a.q1 === 'redesign' || a.q1 === 'move') {
    p += 1;
    r.push('The current site is being replaced, so its content and rankings need review.');
  }
  const changes = [has(a.q3, 'rebrand') && 'a rebrand', has(a.q3, 'merger') && 'a merger or acquisition', has(a.q3, 'audience') && 'a new audience'].filter(Boolean);
  if (changes.length) {
    p += Math.min(changes.length, 2);
    r.push(`A business change is behind the project: ${listWords(changes)}.`);
  }
  if (a.q25 === 'critical') {
    p += 2;
    r.push('Search traffic is critical to the business.');
  } else if (a.q25 === 'important') {
    p += 1;
    r.push('Search traffic is important to the business.');
  }
  if (a.q12 === 'no' || a.q12 === 'unsure') {
    p += 1;
    r.push('There is no content inventory or sitemap to work from.');
  }
  return { key: 'discovery', name: 'Discovery', measures: 'How much we need to learn first', points: p, reasons: r };
}

const FEATURE_POINTS = { search: 1, filtering: 1, maps: 1, booking: 2, calculators: 2 };
const FEATURE_NAMES = { search: 'site search', filtering: 'filtering', maps: 'maps', booking: 'booking', calculators: 'calculators or product finders' };
const SYSTEM_POINTS = { crm: 1, email: 1, scheduling: 1, payments: 2, erp: 2, api: 2 };
const SYSTEM_NAMES = { crm: 'a CRM', email: 'an email platform', scheduling: 'scheduling', payments: 'payments', erp: 'product or inventory data', api: 'other systems' };

function build(a) {
  let p = 0;
  const r = [];
  const features = Object.keys(FEATURE_POINTS).filter((x) => has(a.q18, x));
  if (features.length) {
    p += features.reduce((n, x) => n + FEATURE_POINTS[x], 0);
    r.push(`They need ${listWords(features.map((x) => FEATURE_NAMES[x]))}.`);
  }
  const systems = Object.keys(SYSTEM_POINTS).filter((x) => has(a.q19, x));
  if (systems.length) {
    p += systems.reduce((n, x) => n + SYSTEM_POINTS[x], 0);
    r.push(`The site connects to ${listWords(systems.map((x) => SYSTEM_NAMES[x]))}.`);
  }
  if (a.q13 === 'languages' || a.q13 === 'both') {
    p += 3;
    r.push('The site needs more than one language.');
  } else if (a.q13 === 'regions') {
    p += 2;
    r.push('The site serves more than one region.');
  }
  if (has(a.q22, 'gated')) {
    p += 2;
    r.push('Some content sits behind a gate.');
  }
  if (a.q20 === 'client-tech' || a.q20 === 'client-nontech' || a.q20 === 'mix') {
    p += 1;
    r.push('The client team will edit content, so editing has to be set up for them.');
  }
  if (!r.length) r.push('They need a simple build with a form and analytics.');
  return { key: 'build', name: 'Build', measures: 'How complex the site is to make', points: p, reasons: r };
}

function care(a) {
  let p = 0;
  const r = [];
  if (a.q10 === 'st') {
    p += 2;
    r.push('Signal Theory writes the copy.');
  } else if (a.q10 === 'mix') {
    p += 1;
    r.push('Signal Theory writes part of the copy.');
  } else if (a.q10 === 'unsure') {
    p += 1;
    r.push('Who writes the copy is undecided.');
  }
  if (has(a.q11, 'none')) {
    p += 2;
    r.push('No content is ready to use.');
  }
  if (a.q23 === 'yes') {
    p += 2;
    r.push('Accessibility or legal requirements go beyond WCAG 2.2 AA.');
  }
  if (a.q27 === 'yes') {
    p += 1;
    r.push('Consent or privacy requirements apply.');
  }
  if (has(a.q30, 'improve')) {
    p += 2;
    r.push('They want continuous improvement after launch.');
  } else if (has(a.q30, 'content')) {
    p += 1;
    r.push('They want content updates after launch.');
  }
  if (a.q20 === 'client-nontech') {
    p += 1;
    r.push('Their editors are not technical and will need more training.');
  }
  if (!r.length) r.push('They bring their own content and need little beyond the build.');
  return { key: 'care', name: 'Content and care', measures: 'How much we carry beyond the build', points: p, reasons: r };
}

export function scoreAreas(a = {}) {
  return [creative(a), discovery(a), build(a), care(a)].map((area) => ({ ...area, level: level(area.key, area.points) }));
}
