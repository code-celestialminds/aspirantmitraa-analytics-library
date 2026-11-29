import { STORAGE_KEYS } from "./constants";
import {
  isBrowser,
  sessionGet,
  sessionSet,
  storageGet,
  storageSet,
} from "./storage";
import type { AttributionContext, StoredAttribution } from "./types";

interface SourceClassification {
  source?: string;
  medium?: string;
}

interface StoredSessionAttribution {
  sessionId: string;
  currentSource?: string;
  currentMedium?: string;
  currentCampaign?: string;
  currentTerm?: string;
  currentContent?: string;
  currentReferrer?: string;
}

const AI_DOMAINS: ReadonlyArray<readonly [string, string]> = [
  ["chatgpt.com", "chatgpt.com"],
  ["chat.openai.com", "chatgpt.com"],
  ["gemini.google.com", "gemini.google.com"],
  ["bard.google.com", "gemini.google.com"],
  ["perplexity.ai", "perplexity.ai"],
  ["claude.ai", "claude.ai"],
  ["copilot.microsoft.com", "copilot.microsoft.com"],
  ["grok.com", "grok.com"],
  ["meta.ai", "meta.ai"],
  ["deepseek.com", "deepseek.com"],
  ["you.com", "you.com"],
  ["phind.com", "phind.com"],
  ["poe.com", "poe.com"],
];

const SEARCH_ENGINES: ReadonlyArray<readonly [RegExp, string]> = [
  [/^(?:www\.|encrypted\.)?google\./, "google"],
  [/^com\.google\.android\.googlequicksearchbox$/, "google"],
  [/^google$/, "google"],
  [/^(?:www\.|cn\.)?bing\./, "bing"],
  [/^ntp\.msn\.com$/, "bing"],
  [/^bing$/, "bing"],
  [/^(?:[a-z]{2,3}\.)?(?:search\.)?yahoo\./, "yahoo"],
  [/^yahoo$/, "yahoo"],
  [/^(?:www\.|html\.)?duckduckgo\./, "duckduckgo"],
  [/^duckduckgo$/, "duckduckgo"],
  [/^search\.brave\.com$/, "brave"],
  [/^(?:www\.)?ecosia\.org$/, "ecosia"],
  [/^(?:www\.)?yandex\./, "yandex"],
  [/^ya\.ru$/, "yandex"],
  [/^(?:www\.)?qwant\.com$/, "qwant"],
  [/^(?:www\.)?startpage\.com$/, "startpage"],
  [/^kagi\.com$/, "kagi"],
];

const SOCIAL_DOMAINS: ReadonlyArray<readonly [string, string]> = [
  ["t.co", "x.com"],
  ["x.com", "x.com"],
  ["twitter.com", "x.com"],
  ["linkedin.com", "linkedin.com"],
  ["lnkd.in", "linkedin.com"],
  ["com.linkedin.android", "linkedin.com"],
  ["facebook.com", "facebook.com"],
  ["fb.com", "facebook.com"],
  ["instagram.com", "instagram.com"],
  ["reddit.com", "reddit.com"],
  ["youtube.com", "youtube.com"],
  ["youtu.be", "youtube.com"],
  ["t.me", "telegram"],
  ["telegram.org", "telegram"],
  ["org.telegram.messenger", "telegram"],
  ["wa.me", "whatsapp"],
  ["whatsapp.com", "whatsapp"],
  ["com.whatsapp", "whatsapp"],
  ["quora.com", "quora.com"],
  ["pinterest.com", "pinterest.com"],
  ["threads.net", "threads.net"],
];

function stripSubdomainNoise(host: string): string {
  return host.replace(/^(?:www|m|lm|l|mobile|old)\./, "");
}

function matchDomainSuffix(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

/**
 * Classify a source string or hostname into a canonical source and medium.
 */
export function classifySource(rawSource?: string): SourceClassification {
  if (!rawSource) return {};
  const cleaned = stripSubdomainNoise(rawSource.trim().toLowerCase());
  if (!cleaned) return {};
  if (cleaned === "direct" || cleaned === "(direct)") {
    return { source: "direct", medium: "none" };
  }

  for (const [domain, canonical] of AI_DOMAINS) {
    if (matchDomainSuffix(cleaned, domain)) {
      return { source: canonical, medium: "ai" };
    }
  }

  for (const [pattern, canonical] of SEARCH_ENGINES) {
    if (pattern.test(cleaned)) {
      return { source: canonical, medium: "organic" };
    }
  }

  for (const [domain, canonical] of SOCIAL_DOMAINS) {
    if (matchDomainSuffix(cleaned, domain)) {
      return { source: canonical, medium: "social" };
    }
  }

  return { source: cleaned, medium: "referral" };
}

function readStored(): StoredAttribution | null {
  const raw = storageGet(STORAGE_KEYS.attribution);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredAttribution;
  } catch {
    return null;
  }
}

function writeStored(data: StoredAttribution): void {
  storageSet(STORAGE_KEYS.attribution, JSON.stringify(data));
}

function readSessionAttribution(sessionId?: string): StoredSessionAttribution | null {
  if (!sessionId) return null;
  const raw = sessionGet(STORAGE_KEYS.sessionAttribution);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredSessionAttribution;
    return parsed?.sessionId === sessionId ? parsed : null;
  } catch {
    return null;
  }
}

function writeSessionAttribution(data: StoredSessionAttribution): void {
  sessionSet(STORAGE_KEYS.sessionAttribution, JSON.stringify(data));
}

function parseUtm(search: string): {
  source?: string;
  medium?: string;
  campaign?: string;
  term?: string;
  content?: string;
} {
  try {
    const params = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);
    let source = params.get("utm_source")?.trim() || undefined;
    let medium = params.get("utm_medium")?.trim() || undefined;
    const campaign = params.get("utm_campaign")?.trim() || undefined;
    const term = params.get("utm_term")?.trim() || undefined;
    const content = params.get("utm_content")?.trim() || undefined;

    if (!source) {
      if (params.has("gclid") || params.has("gbraid") || params.has("wbraid")) {
        source = "google";
        medium = medium || "cpc";
      } else if (params.has("fbclid")) {
        source = "facebook.com";
        medium = medium || "cpc";
      } else if (params.has("msclkid")) {
        source = "bing";
        medium = medium || "cpc";
      } else if (params.has("ttclid")) {
        source = "tiktok.com";
        medium = medium || "cpc";
      } else if (params.has("li_fat_id")) {
        source = "linkedin.com";
        medium = medium || "cpc";
      }
    }

    return { source, medium, campaign, term, content };
  } catch {
    return {};
  }
}

function referrerSource(referrer: string): SourceClassification {
  if (!referrer) return {};
  try {
    const url = new URL(referrer);
    const host = url.hostname.toLowerCase();
    if (!host) return {};
    return classifySource(host);
  } catch {
    return {};
  }
}

function baseHostname(host: string): string {
  return host.toLowerCase().replace(/^www\./, "");
}

function isSameOriginReferrer(referrer: string): boolean {
  if (!referrer || !isBrowser()) return false;
  try {
    const ref = new URL(referrer);
    if (ref.origin === window.location.origin) return true;
    return baseHostname(ref.hostname) === baseHostname(window.location.hostname);
  } catch {
    return false;
  }
}

/**
 * Capture / refresh attribution. First-touch fields are never overwritten,
 * and current-session touch persists across internal navigation within a session.
 */
export function captureAttribution(sessionId?: string): AttributionContext {
  if (!isBrowser()) return {};

  const search = window.location.search || "";
  const utm = parseUtm(search);
  const rawReferrer = document.referrer || "";
  const sameOrigin = isSameOriginReferrer(rawReferrer);
  const externalReferrer = sameOrigin ? "" : rawReferrer;
  const fromReferrer = externalReferrer ? referrerSource(externalReferrer) : {};

  const hasUtm = Boolean(
    utm.source || utm.medium || utm.campaign || utm.term || utm.content,
  );
  const utmClassified = utm.source ? classifySource(utm.source) : {};

  let currentSource = hasUtm
    ? utmClassified.source || utm.source
    : fromReferrer.source;
  let currentMedium = hasUtm
    ? utm.medium ||
      utmClassified.medium ||
      fromReferrer.medium ||
      (currentSource ? "referral" : undefined)
    : fromReferrer.medium;
  let currentCampaign = hasUtm ? utm.campaign : undefined;
  let currentTerm = hasUtm ? utm.term : undefined;
  let currentContent = hasUtm ? utm.content : undefined;
  let currentReferrer = externalReferrer || undefined;

  if (currentSource || currentReferrer) {
    if (sessionId) {
      writeSessionAttribution({
        sessionId,
        currentSource,
        currentMedium,
        currentCampaign,
        currentTerm,
        currentContent,
        currentReferrer,
      });
    }
  } else {
    const sessionTouch = readSessionAttribution(sessionId);
    if (sessionTouch) {
      currentSource = sessionTouch.currentSource;
      currentMedium = sessionTouch.currentMedium;
      currentCampaign = sessionTouch.currentCampaign;
      currentTerm = sessionTouch.currentTerm;
      currentContent = sessionTouch.currentContent;
      currentReferrer = sessionTouch.currentReferrer;
    }
  }

  let stored = readStored();
  if (!stored) {
    const isDirect = !currentSource && !externalReferrer;
    stored = {
      firstSource: currentSource || (isDirect ? "direct" : undefined),
      firstMedium:
        currentMedium ||
        (currentSource ? "referral" : isDirect ? "none" : undefined),
      firstCampaign: currentCampaign,
      firstTerm: currentTerm,
      firstContent: currentContent,
      firstReferrer: externalReferrer || undefined,
      firstLandingPage: `${window.location.pathname}${window.location.search}`,
    };
    writeStored(stored);
  }

  return {
    firstSource: stored.firstSource,
    firstMedium: stored.firstMedium,
    firstCampaign: stored.firstCampaign,
    firstTerm: stored.firstTerm,
    firstContent: stored.firstContent,
    firstReferrer: stored.firstReferrer,
    firstLandingPage: stored.firstLandingPage,
    currentSource,
    currentMedium,
    currentCampaign,
    currentTerm,
    currentContent,
    currentReferrer,
  };
}

export function getAttributionSnapshot(sessionId?: string): AttributionContext {
  return captureAttribution(sessionId);
}
