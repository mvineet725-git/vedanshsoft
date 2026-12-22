import { describe, expect, it } from "vitest";
import { shouldReload } from "./loadErrorReload";

function memoryStorage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
}

const NOW = 1_800_000_000_000;

describe("reload after a load error", () => {
  it("reloads once, then not again within a minute", () => {
    const storage = memoryStorage();
    expect(shouldReload(storage, true, NOW)).toBe(true);
    expect(shouldReload(storage, true, NOW + 5_000)).toBe(false);
    expect(shouldReload(storage, true, NOW + 61_000)).toBe(true);
  });

  it("does not reload while offline", () => {
    expect(shouldReload(memoryStorage(), false, NOW)).toBe(false);
  });

  it("does not reload when storage is blocked", () => {
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {},
    };
    expect(shouldReload(blocked, true, NOW)).toBe(false);
  });
});
