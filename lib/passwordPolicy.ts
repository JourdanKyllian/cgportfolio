/**
 * Politique de mot de passe conforme à la recommandation CNIL (délibération n° 2022-100 / RGPD) :
 * - minimum 12 caractères ;
 * - 4 classes de caractères : majuscule, minuscule, chiffre, caractère spécial ;
 * - refus des suites / répétitions évidentes (ex : `azerty`, `azertyazertyazerty`, `123456`).
 */

export const CNIL_MIN_PASSWORD_LENGTH = 12;

export interface PasswordRuleResult {
  readonly id: "length" | "upper" | "lower" | "digit" | "special" | "pattern";
  readonly label: string;
  readonly passed: boolean;
}

export interface PasswordEvaluation {
  readonly isValid: boolean;
  readonly score: number; // 0 à 4
  readonly strengthLabel: "Vide" | "Faible" | "Moyen" | "Bon" | "Conforme CNIL";
  readonly rules: readonly PasswordRuleResult[];
  readonly firstError: string | null;
}

const COMMON_FRAGMENTS = [
  "azerty",
  "qwerty",
  "123456",
  "password",
  "motdepasse",
  "admin",
  "soleil",
  "bonjour",
  "000000",
];

function hasWeakPattern(password: string): boolean {
  if (!password) return false;
  const lower = password.toLowerCase();

  // Motifs courants connus
  if (COMMON_FRAGMENTS.some((frag) => lower.includes(frag))) {
    return true;
  }

  // Même caractère répété 4 fois de suite (ex : aaaa, Aaaa, 1111)
  if (/(.)\1{3,}/.test(lower)) {
    return true;
  }

  // Chaîne constituée d'un motif répété (ex : abcabcabc, Test1!Test1!)
  if (/^(.{2,})\1+$/.test(lower)) {
    return true;
  }

  return false;
}

export function evaluatePassword(password: string): PasswordEvaluation {
  const value = password ?? "";

  const rules: PasswordRuleResult[] = [
    {
      id: "length",
      label: `Au moins ${CNIL_MIN_PASSWORD_LENGTH} caractères`,
      passed: value.length >= CNIL_MIN_PASSWORD_LENGTH,
    },
    {
      id: "upper",
      label: "1 majuscule (A–Z)",
      passed: /[A-Z]/.test(value),
    },
    {
      id: "lower",
      label: "1 minuscule (a–z)",
      passed: /[a-z]/.test(value),
    },
    {
      id: "digit",
      label: "1 chiffre (0–9)",
      passed: /[0-9]/.test(value),
    },
    {
      id: "special",
      label: "1 caractère spécial (!@#$…)",
      passed: /[^A-Za-z0-9\s]/.test(value),
    },
    {
      id: "pattern",
      label: "Pas de suite ou répétition évidente",
      passed: value.length > 0 && !hasWeakPattern(value),
    },
  ];

  const passedCount = rules.filter((r) => r.passed).length;
  const isValid = value.length > 0 && passedCount === rules.length;
  const failed = rules.find((r) => !r.passed) ?? null;

  let score = 0;
  let strengthLabel: PasswordEvaluation["strengthLabel"] = "Vide";
  if (value.length > 0) {
    if (isValid) {
      score = 4;
      strengthLabel = "Conforme CNIL";
    } else if (passedCount >= 5) {
      score = 3;
      strengthLabel = "Bon";
    } else if (passedCount >= 3) {
      score = 2;
      strengthLabel = "Moyen";
    } else {
      score = 1;
      strengthLabel = "Faible";
    }
  }

  const firstError =
    value.length === 0
      ? "Veuillez saisir un nouveau mot de passe."
      : failed
        ? `Mot de passe non conforme CNIL : ${failed.label.toLowerCase()}.`
        : null;

  return {
    isValid,
    score,
    strengthLabel,
    rules,
    firstError,
  };
}

/**
 * Génère un mot de passe robuste conforme CNIL avec Web Crypto (`getRandomValues`).
 */
export function generateSecurePassword(length = 16): string {
  const safeLen = Math.max(CNIL_MIN_PASSWORD_LENGTH, Math.min(length, 64));
  const uppers = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lowers = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const specials = "!@#$%&*()-_=+?.,";
  const all = uppers + lowers + digits + specials;

  const randomIndex = (max: number): number => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % max;
  };

  const chars = [
    uppers[randomIndex(uppers.length)],
    lowers[randomIndex(lowers.length)],
    digits[randomIndex(digits.length)],
    specials[randomIndex(specials.length)],
  ];

  while (chars.length < safeLen) {
    chars.push(all[randomIndex(all.length)]);
  }

  // Mélange Fisher-Yates cryptographique
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomIndex(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join("");
}
