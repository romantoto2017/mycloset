import { describe, it, expect, vi, afterEach } from "vitest";
import { isStandalone, isIOS } from "./storage";

afterEach(() => vi.unstubAllGlobals());

describe("isStandalone", () => {
  it("true si iOS marca navigator.standalone", () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    vi.stubGlobal("navigator", { standalone: true, userAgent: "" });
    expect(isStandalone()).toBe(true);
  });
  it("true si display-mode standalone", () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: true }) });
    vi.stubGlobal("navigator", { userAgent: "" });
    expect(isStandalone()).toBe(true);
  });
  it("false en navegador común", () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    vi.stubGlobal("navigator", { userAgent: "" });
    expect(isStandalone()).toBe(false);
  });
});

describe("isIOS", () => {
  it("detecta iPhone", () => {
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", maxTouchPoints: 5, platform: "iPhone" });
    expect(isIOS()).toBe(true);
  });
  it("detecta iPad que se hace pasar por Mac", () => {
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", maxTouchPoints: 5, platform: "MacIntel" });
    expect(isIOS()).toBe(true);
  });
  it("Android no es iOS", () => {
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Linux; Android 14)", maxTouchPoints: 5, platform: "Linux" });
    expect(isIOS()).toBe(false);
  });
});
