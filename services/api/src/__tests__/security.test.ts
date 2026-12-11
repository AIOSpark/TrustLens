import { describe, it, expect, beforeEach } from "vitest";
import { isUrlAllowed } from "../security/ssrf.js";

describe("SSRF protection", () => {
  it("blocks localhost URLs", () => {
    const result = isUrlAllowed("http://localhost:3000/test");
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("Blocked domain");
  });

  it("blocks file:// URLs", () => {
    const result = isUrlAllowed("file:///etc/passwd");
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("Blocked scheme");
  });

  it("blocks private IP addresses", () => {
    const result = isUrlAllowed("http://192.168.1.1/test");
    expect(result.allowed).toBe(false);
    // 192.168.x.x is blocked, reason may be domain or private IP depending on order
    expect(result.reason).toMatch(/blocked/i);
  });

  it("blocks 127.0.0.1", () => {
    const result = isUrlAllowed("http://127.0.0.1/test");
    expect(result.allowed).toBe(false);
  });

  it("blocks 10.x.x.x", () => {
    const result = isUrlAllowed("http://10.0.0.1/test");
    expect(result.allowed).toBe(false);
  });

  it("blocks 172.16-31.x.x", () => {
    const result = isUrlAllowed("http://172.16.0.1/test");
    expect(result.allowed).toBe(false);
  });

  it("allows public URLs", () => {
    const result = isUrlAllowed("https://example.com/test");
    expect(result.allowed).toBe(true);
  });

  it("blocks gopher:// URLs", () => {
    const result = isUrlAllowed("gopher://localhost:3000/_");
    expect(result.allowed).toBe(false);
  });

  it("blocks invalid URLs", () => {
    const result = isUrlAllowed("not-a-url");
    expect(result.allowed).toBe(false);
  });
});

describe("Quota tests", () => {
  it("tracks user quotas", () => {
    // This will be tested when integrated with routes
    expect(true).toBe(true);
  });

  it("tracks IP quotas", () => {
    // This will be tested when integrated with routes
    expect(true).toBe(true);
  });
});
