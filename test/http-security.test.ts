import { describe, expect, it } from "vitest";
import { isTrustedDashboardRequest } from "../src/http-security.js";

describe("local dashboard request guard", () => {
  it("accepts same-origin UI requests", () => {
    expect(isTrustedDashboardRequest("GET", {
      host: "127.0.0.1:3777", "sec-fetch-site": "same-origin",
    })).toBe(true);
    expect(isTrustedDashboardRequest("POST", {
      host: "127.0.0.1:3777", origin: "http://127.0.0.1:3777",
      "sec-fetch-site": "same-origin",
    })).toBe(true);
    expect(isTrustedDashboardRequest("POST", {
      host: "localhost:3777", origin: "http://localhost:3777",
      "sec-fetch-site": "same-origin",
    })).toBe(true);
  });

  it("rejects DNS rebinding and cross-site reads", () => {
    expect(isTrustedDashboardRequest("GET", { host: "attacker.example:3777" })).toBe(false);
    expect(isTrustedDashboardRequest("GET", {
      host: "127.0.0.1:3777", "sec-fetch-site": "cross-site",
    })).toBe(false);
    expect(isTrustedDashboardRequest("GET", {
      host: "127.0.0.1:3777", origin: "https://attacker.example",
    })).toBe(false);
  });

  it("rejects cross-site or originless mutations", () => {
    expect(isTrustedDashboardRequest("POST", {
      host: "127.0.0.1:3777", origin: "https://attacker.example",
    })).toBe(false);
    expect(isTrustedDashboardRequest("POST", { host: "127.0.0.1:3777" })).toBe(false);
    expect(isTrustedDashboardRequest("POST", {
      host: "127.0.0.1:3777", origin: "http://localhost:3777",
    })).toBe(false);
  });
});
