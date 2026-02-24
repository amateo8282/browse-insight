// Browse Insight - Site classification engine

import {
  PRODUCTIVE_DOMAINS,
  UNPRODUCTIVE_DOMAINS,
  PRODUCTIVE_PATTERNS,
  CATEGORIES
} from './constants.js';
import { getCustomRules } from './storage.js';

export function extractDomain(url) {
  try {
    const hostname = new URL(url).hostname;
    return hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export async function classifySite(url) {
  const domain = extractDomain(url);
  if (!domain) return CATEGORIES.NEUTRAL;

  const customRules = await getCustomRules();

  if (customRules.productive && customRules.productive.some(d => domain.includes(d))) {
    return CATEGORIES.PRODUCTIVE;
  }
  if (customRules.unproductive && customRules.unproductive.some(d => domain.includes(d))) {
    return CATEGORIES.UNPRODUCTIVE;
  }

  if (PRODUCTIVE_DOMAINS.some(d => domain.includes(d) || domain.endsWith('.' + d))) {
    return CATEGORIES.PRODUCTIVE;
  }
  if (UNPRODUCTIVE_DOMAINS.some(d => domain.includes(d) || domain.endsWith('.' + d))) {
    return CATEGORIES.UNPRODUCTIVE;
  }

  for (const pattern of PRODUCTIVE_PATTERNS) {
    if (pattern.test(domain)) {
      return CATEGORIES.PRODUCTIVE;
    }
  }

  return CATEGORIES.NEUTRAL;
}

export function classifySiteSync(url, customRules = { productive: [], unproductive: [] }) {
  const domain = extractDomain(url);
  if (!domain) return CATEGORIES.NEUTRAL;

  if (customRules.productive && customRules.productive.some(d => domain.includes(d))) {
    return CATEGORIES.PRODUCTIVE;
  }
  if (customRules.unproductive && customRules.unproductive.some(d => domain.includes(d))) {
    return CATEGORIES.UNPRODUCTIVE;
  }

  if (PRODUCTIVE_DOMAINS.some(d => domain.includes(d) || domain.endsWith('.' + d))) {
    return CATEGORIES.PRODUCTIVE;
  }
  if (UNPRODUCTIVE_DOMAINS.some(d => domain.includes(d) || domain.endsWith('.' + d))) {
    return CATEGORIES.UNPRODUCTIVE;
  }

  for (const pattern of PRODUCTIVE_PATTERNS) {
    if (pattern.test(domain)) {
      return CATEGORIES.PRODUCTIVE;
    }
  }

  return CATEGORIES.NEUTRAL;
}
