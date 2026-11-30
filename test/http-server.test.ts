import http from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { createDashboardServer } from "../src/agent.js";

describe("dashboard HTTP boundary", () => {
  it("rejects foreign hosts and browser origins before reaching API handlers", async () => {
    const server = createDashboardServer({ mode: "setup", config: null, heartbeat: null });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = (server.address() as AddressInfo).port;

    async function send(method: string, pathname: string, headers: Record<string, string>) {
      return new Promise<{ status: number; headers: http.IncomingHttpHeaders }>((resolve, reject) => {
        const req = http.request({
          hostname: "127.0.0.1", port, path: pathname, method,
          headers: { Host: "localhost:3777", ...headers },
        }, (res) => {
          res.resume();
          res.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers }));
        });
        req.on("error", reject);
        req.end();
      });
    }

    try {
      expect((await send("GET", "/api/status", { Host: "attacker.example:3777" })).status).toBe(403);
      expect((await send("GET", "/api/status", { "Sec-Fetch-Site": "cross-site" })).status).toBe(403);
      expect((await send("POST", "/api/status", { Origin: "https://attacker.example" })).status).toBe(403);
      expect((await send("POST", "/api/status", {})).status).toBe(403);

      const local = await send("GET", "/api/status", {});
      expect(local.status).toBe(503); // Accepted, then rejected because the test agent is unconfigured.
      expect(local.headers["x-frame-options"]).toBe("DENY");
      expect(local.headers["content-security-policy"]).toBe("frame-ancestors 'none'");
      expect((await send("GET", "/api/setup/agent-lookup", {})).status).toBe(405);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
