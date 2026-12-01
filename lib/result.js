// The short result a client sees after sending their answers.
// It describes the project in plain words. It never names a tier, because a tier can read as a price.

import { scoreAreas } from './areas';

const has = (v, x) => Array.isArray(v) && v.includes(x);
const listWords = (items) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

const FEATURES = {
  search: 'site search',
  filtering: 'filtering',
  maps: 'a location finder',
  booking: 'booking',
  calculators: 'a calculator or product finder',
  login: 'login',
  ecommerce: 'an online store',
};

export function clientResult(a = {}) {
  const [creative, discovery] = scoreAreas(a);
  const platform = has(a.q22, 'accounts') || has(a.q22, 'roles') || has(a.q18, 'login') || has(a.q18, 'ecommerce');

  let headline;
  if (platform) headline = 'A site that works like software, where people sign in or buy';
  else if (creative.level === 3) headline = 'A standout site built around an experience people remember';
  else if (creative.level === 2) headline = 'A site tailored to your brand';
  else headline = 'A polished site built on proven patterns';
  if (!platform && discovery.level === 3) headline += ', with more to learn up front';

  const points = [];
  const start = {
    new: 'You are starting a new site',
    redesign: 'You are replacing your current site',
    move: 'You are moving to a new platform',
    refresh: 'You are refreshing part of your site',
  }[a.q1];
  if (start) points.push(`${start}${has(a.q3, 'audience') ? ' and reaching a new audience' : ''}.`);
  if (a.q25 === 'critical') points.push('Search traffic is critical to your business.');
  else if (a.q25 === 'important') points.push('Search traffic matters to your business.');
  const features = Object.keys(FEATURES).filter((x) => has(a.q18, x));
  if (features.length) points.push(`You need ${listWords(features.map((x) => FEATURES[x]))}.`);
  if (a.q13 && a.q13 !== 'no') points.push('The site needs more than one language or region.');
  if (a.q10 === 'st' || a.q10 === 'mix') points.push('You want our help with the copy.');
  if (a.q31 === 'yes') points.push('You have a hard launch date.');

  return { headline, points: points.slice(0, 4) };
}
