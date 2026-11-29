import { isBrowser } from "./storage";

const BOT_UA_PATTERN =
  /(?:\bbots?\b|googlebot|bingbot|bingpreview|slurp|duckduckbot|baiduspider|yandexbot|sogou|exabot|facebot|ia_archiver|applebot|ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|bytespider|gptbot|chatgpt-user|oai-searchbot|claudebot|claude-web|anthropic-ai|perplexitybot|google-extended|ccbot|facebookexternalhit|twitterbot|linkedinbot|discordbot|telegrambot|slackbot|whatsapp|crawl(?:er|ing)?|spider|headlesschrome|phantomjs|puppeteer|playwright|selenium|webdriver|cypress|chrome-lighthouse|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|statuscake|curl\/|wget\/|python-requests|python-urllib|go-http-client|axios\/|node-fetch|undici|okhttp)/i;

const AUTOMATION_GLOBALS = [
  "_phantom",
  "callPhantom",
  "__nightmare",
  "Cypress",
  "__playwright",
  "__pwInitScripts",
  "domAutomation",
  "domAutomationController",
] as const;

/**
 * Returns the matched bot/automation reason if the current environment looks
 * like a crawler or headless browser, or null for regular browsers.
 */
export function getBotSignal(): string | null {
  if (!isBrowser()) return null;

  try {
    if (typeof navigator !== "undefined") {
      if (navigator.webdriver === true) {
        return "webdriver";
      }

      if (typeof navigator.userAgent === "string") {
        const ua = navigator.userAgent.trim();
        if (ua.length === 0) return "empty_ua";
        if (BOT_UA_PATTERN.test(ua)) return "bot_ua";
      }
    }

    const win = window as unknown as Record<string, unknown>;
    for (const key of AUTOMATION_GLOBALS) {
      if (win[key]) {
        return `automation_${key}`;
      }
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * True when client heuristics identify an automated crawler or headless browser.
 */
export function isLikelyBot(): boolean {
  return getBotSignal() !== null;
}
