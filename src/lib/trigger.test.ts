import { describe, expect, it } from "vitest";
import { matchesTrigger, normalize } from "./trigger";

describe("normalize", () => {
  it("strips leading mention, accents, punctuation and case", () => {
    expect(normalize("@fulano  Éu  quéro!!")).toBe("EU QUERO");
  });
});

describe("matchesTrigger exact", () => {
  const m = (t: string) => matchesTrigger(t, "EU QUERO", "exact");
  it("fires on keyword variations", () => {
    expect(m("eu quero")).toBe(true);
    expect(m("EU QUERO!!")).toBe(true);
    expect(m("@perfil eu quero")).toBe(true);
    expect(m("Eu queró 🙏")).toBe(true);
  });
  it("does not fire on longer sentences or noise", () => {
    expect(m("eu quero o link")).toBe(false);
    expect(m("quero")).toBe(false);
    expect(m("")).toBe(false);
    expect(m("😂😂")).toBe(false);
    expect(m("kkkk")).toBe(false);
  });
});

describe("matchesTrigger contains", () => {
  it("fires when keyword appears anywhere", () => {
    expect(matchesTrigger("olha, eu quero muito", "EU QUERO", "contains")).toBe(true);
    expect(matchesTrigger("quero", "EU QUERO", "contains")).toBe(false);
  });
});

describe("matchesTrigger contains_or_short_request", () => {
  const m = (t: string) => matchesTrigger(t, "PROMPTS", "contains_or_short_request");
  it("fires on keyword or short request", () => {
    expect(m("me manda os prompts")).toBe(true);
    expect(m("quero")).toBe(true);
    expect(m("manda link")).toBe(true);
  });
  it("ignores long chatter and empty", () => {
    expect(m("eu quero saber como você fez isso")).toBe(false);
    expect(m("kkkk")).toBe(false);
    expect(m("   ")).toBe(false);
  });
});
