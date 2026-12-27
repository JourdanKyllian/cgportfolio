import { describe, expect, it } from "vitest";
import {
  CNIL_MIN_PASSWORD_LENGTH,
  evaluatePassword,
  generateSecurePassword,
} from "@/lib/passwordPolicy";

describe("passwordPolicy (CNIL / RGPD)", () => {
  it("refuse un mot de passe vide", () => {
    const res = evaluatePassword("");
    expect(res.isValid).toBe(false);
    expect(res.score).toBe(0);
    expect(res.strengthLabel).toBe("Vide");
  });

  it("refuse 'azertyazertyazertyazerty' (pas de majuscule, chiffre, spécial et répétition)", () => {
    const res = evaluatePassword("azertyazertyazertyazerty");
    expect(res.isValid).toBe(false);
    expect(res.rules.find((r) => r.id === "pattern")?.passed).toBe(false);
    expect(res.rules.find((r) => r.id === "upper")?.passed).toBe(false);
    expect(res.rules.find((r) => r.id === "digit")?.passed).toBe(false);
    expect(res.rules.find((r) => r.id === "special")?.passed).toBe(false);
  });

  it("refuse un mot de passe trop court ou avec motif répété", () => {
    expect(evaluatePassword("Ab1!short").isValid).toBe(false);
    expect(evaluatePassword("Test1!Test1!").isValid).toBe(false);
    expect(evaluatePassword("Aaaa1!bcdefg").isValid).toBe(false);
    expect(evaluatePassword("Azerty123!@#").isValid).toBe(false);
  });

  it("accepte un mot de passe fort conforme CNIL", () => {
    const res = evaluatePassword("Cavalier#84Norm!");
    expect(res.isValid).toBe(true);
    expect(res.score).toBe(4);
    expect(res.strengthLabel).toBe("Conforme CNIL");
    expect(res.firstError).toBeNull();
  });

  it("génère systématiquement des mots de passe conformes CNIL", () => {
    for (let i = 0; i < 10; i += 1) {
      const pwd = generateSecurePassword(16);
      expect(pwd.length).toBe(16);
      expect(evaluatePassword(pwd).isValid).toBe(true);
    }
    expect(generateSecurePassword(4).length).toBe(CNIL_MIN_PASSWORD_LENGTH);
  });
});
