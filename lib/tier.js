// Tier recommendation.
// Four areas are scored: creative, discovery, build, and content and care.
// Creative sets the floor. The tier moves up one level when at least two other areas point higher.
// Accounts, logins or a store make it Tier 4. Page count never changes the tier.

import { findAddOns } from './addons';
import { scoreAreas } from './areas';

export const TIERS = {
  1: {
    name: 'Tier 1 Lightweight',
    summary: 'A polished site on proven layouts with the brand applied.',
    includes: [
      'Starter layouts with the brand applied',
      'Hover states, transitions and standard interactions',
      'Page preview of the homepage and one inner page',
      'One review round per stage',
    ],
  },
  2: {
    name: 'Tier 2 Standard',
    summary: 'A custom design direction chosen from two concepts.',
    includes: [
      'Two creative concepts with a living style guide',
      'Page preview of three templates, checked with 3 to 5 users',
      'Two review rounds per stage',
    ],
  },
  3: {
    name: 'Tier 3 Custom',
    summary: 'A signature experience with deeper research and prototyping.',
    includes: [
      'Two creative concepts and a signature interaction',
      'Templates and prototypes of key flows, tested with users',
      'Full five-phase user research',
      'Three review rounds per stage',
    ],
  },
  4: {
    name: 'Tier 4 Platform',
    summary: 'A site that works like software, where people sign in and use it.',
    includes: [
      'Its own discovery phase with a technical plan',
      'A standalone design system',
      'Accounts, custom systems and a security review',
      'Review rounds set per phase',
    ],
  },
};

const has = (v, x) => Array.isArray(v) && v.includes(x);

export function recommend(a = {}) {
  const keyed = [];

  // Score the four areas. Creative sets the floor.
  const areas = scoreAreas(a);
  const creativeArea = areas[0];
  const others = areas.slice(1);
  const creative = creativeArea.level;
  const score = creativeArea.points;
  const higher = others.filter((x) => x.level > creative);
  const raised = creative < 3 && higher.length >= 2;
  let tier = raised ? creative + 1 : creative;

  const reasons = [`Creative sets the floor at ${TIERS[creative].name}.`];
  if (raised) {
    reasons.push(`${listWords(higher.map((x) => x.name))} point higher, so the recommendation moves up one level.`);
  } else if (higher.length === 1) {
    reasons.push(`${higher[0].name} points higher, but one area alone does not move the tier. Its extra needs show as add-ons.`);
  } else {
    reasons.push('No other area points higher, so the tier stays at the creative level.');
  }

  const newAssets = ['photo', 'video', 'illustration', 'icons'].filter((x) => has(a.q17, x));
  if (has(a.q17, 'photo') || has(a.q17, 'video')) {
    keyed.push({ key: 'photo', text: 'New photography or video is needed. Scope it as a production cost.' });
  }
  if (a.q14 === 'rebrand' || has(a.q3, 'rebrand')) {
    keyed.push({ key: 'rebrand', text: 'A rebrand is in play. Confirm timing and whether brand work is a separate scope.' });
  }

  // Platform signals: the site works like software
  const platform = [];
  if (has(a.q22, 'accounts')) platform.push('user accounts');
  if (has(a.q22, 'roles')) platform.push('role-based permissions');
  if (has(a.q18, 'login')) platform.push('login');
  if (has(a.q18, 'ecommerce')) platform.push('an online store');

  const baseTier = tier;
  if (platform.length > 0) {
    tier = 4;
    reasons.length = 0;
    reasons.push(`The site works like software. They need ${listWords(platform)}.`);
    reasons.push(`Without those, their answers would point to ${TIERS[baseTier].name}.`);
  }

  // Scoping flags. These affect the build, not the tier.
  const flag = (key, text) => keyed.push({ key, text });
  if (a.q9 === '11-15' || a.q9 === '16+') flag('pages', 'Many page types. Plan extra template time in build-out.');
  if (a.q9 === 'unsure') flag('pagesUnsure', 'Page types are unknown. Settle the page list in discovery.');
  if (a.q13 && a.q13 !== 'no') flag('multi', 'Multiple languages or regions. Plan the content structure early.');
  if (a.q10 === 'st' || a.q10 === 'mix') flag('copy', 'Signal Theory is writing some or all of the copy.');
  if (a.q10 === 'unsure') flag('copyUnsure', 'Copy ownership is undecided. Resolve before direction starts.');
  if (has(a.q11, 'none')) flag('noContent', 'No content is ready. Content is the biggest schedule risk.');
  if (a.q5 === 'none' || a.q5 === 'analytics') flag('research', 'Little or no audience research exists. Plan user research in discovery.');
  if (a.q5 === 'recent') flag('researchRecent', 'Recent research exists. Start discovery from it.');
  const systems = (a.q19 || []).filter((x) => x !== 'none' && x !== 'unsure');
  if (systems.length >= 3) flag('systems', `${systems.length} systems to connect. Involve development in discovery.`);
  if (has(a.q19, 'unsure')) flag('systemsUnsure', 'Integrations are unknown. Confirm them in discovery.');
  if (has(a.q22, 'gated') && tier !== 4) flag('gated', 'Gated content is needed without full accounts. Confirm how access works.');
  if (a.q20 === 'client-nontech') flag('nontech', 'Non-technical editors will run the site. Editing has to be simple. Consider Framer.');
  if (a.q21 === 'preferred' || a.q21 === 'contract') flag('cms', 'They have a CMS, host or vendor preference. Check the note before choosing the build path.');
  if (a.q23 === 'yes') flag('a11y', 'Accessibility or legal requirements go beyond WCAG 2.2 AA.');
  if (a.q25 === 'critical') flag('search', 'Search is critical to the business. Include a full search audit and redirect plan.');
  if (a.q27 === 'yes') flag('privacy', 'Tracking, consent or privacy requirements apply.');
  if (a.q31 === 'yes') flag('date', 'There is a hard launch date. Check it against the tier timeline.');
  if (a.q1 === 'move') flag('move', 'This is a platform move. Plan content migration and redirects.');
  if (a.q1 === 'refresh') flag('refresh', 'This is a partial refresh. Confirm which pages are in scope.');
  if (has(a.q3, 'merger')) flag('merger', 'A merger or acquisition is involved. Expect ownership and access questions.');

  // Add-ons: asks that sit outside the recommended tier. A flag that became an add-on is not repeated.
  const addOns = findAddOns(a, tier);
  const covered = new Set(addOns.map((x) => x.key));
  const flags = keyed.filter((f) => !covered.has(f.key)).map((f) => f.text);

  return {
    tier,
    tierInfo: TIERS[tier],
    creative,
    creativeInfo: TIERS[creative],
    areas,
    raised,
    baseTier,
    score,
    reasons,
    flags,
    addOns,
    newAssets,
  };
}

function listWords(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}
