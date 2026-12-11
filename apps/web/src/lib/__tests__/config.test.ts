import { describe, it, expect } from "vitest";
import { PLAY_STORE_URL, SUPPORT_EMAIL, PRIVACY_EMAIL, DOCUMENT_DATE } from "../../config";



describe("config", () => {
  it("has a non-empty PLAY_STORE_URL", () => {
    expect(PLAY_STORE_URL.length).toBeGreaterThan(0);
    expect(PLAY_STORE_URL).toMatch(/^https:\/\//);
  });

  it("has a non-empty SUPPORT_EMAIL", () => {
    expect(SUPPORT_EMAIL.length).toBeGreaterThan(0);
    expect(SUPPORT_EMAIL).toMatch(/@/);
  });

  it("has a non-empty PRIVACY_EMAIL", () => {
    expect(PRIVACY_EMAIL.length).toBeGreaterThan(0);
    expect(PRIVACY_EMAIL).toMatch(/@/);
  });

  it("has a DOCUMENT_DATE", () => {
    expect(DOCUMENT_DATE.length).toBeGreaterThan(0);
  });
});
