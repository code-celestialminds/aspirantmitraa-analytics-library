import { describe, expect, it } from "vitest";
import { createAnalytics } from "../src/createAnalytics";
import { isLikelyBot } from "../src/bot";
import {
  ENDPOINT,
  installBeaconMock,
  setupAnalyticsTestHooks,
} from "./helpers";

setupAnalyticsTestHooks();

describe("bot detection", () => {
  it("detects navigator.webdriver and drops events by default", () => {
    const sendBeacon = installBeaconMock();
    const originalWebdriver = navigator.webdriver;
    Object.defineProperty(navigator, "webdriver", {
      configurable: true,
      get: () => true,
    });

    try {
      expect(isLikelyBot()).toBe(true);
      const analytics = createAnalytics({ endpoint: ENDPOINT });
      analytics.page({ path: "/" });
      analytics.track("CTA_CLICK");
      expect(sendBeacon).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(navigator, "webdriver", {
        configurable: true,
        get: () => originalWebdriver,
      });
    }
  });

  it("detects crawler and headless user agents", () => {
    const originalUa = navigator.userAgent;
    Object.defineProperty(navigator, "userAgent", {
      configurable: true,
      get: () => "Mozilla/5.0 (compatible; Bytespider; https://zhanzhang.toutiao.com/)",
    });

    try {
      expect(isLikelyBot()).toBe(true);
    } finally {
      Object.defineProperty(navigator, "userAgent", {
        configurable: true,
        get: () => originalUa,
      });
    }
  });

  it("allows overriding ignoreBots to false", () => {
    const sendBeacon = installBeaconMock();
    const originalWebdriver = navigator.webdriver;
    Object.defineProperty(navigator, "webdriver", {
      configurable: true,
      get: () => true,
    });

    try {
      const analytics = createAnalytics({ endpoint: ENDPOINT, ignoreBots: false });
      analytics.track("TEST_EVENT");
      expect(sendBeacon).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(navigator, "webdriver", {
        configurable: true,
        get: () => originalWebdriver,
      });
    }
  });
});
