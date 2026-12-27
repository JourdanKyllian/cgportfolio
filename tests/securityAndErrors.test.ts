import { describe, expect, it } from "vitest";
import {
  ERROR_MESSAGES,
  getErrorByCode,
  getErrorByHttpStatus,
  isValidEmailFormat,
} from "@/lib/errors";
import { sanitizeHtml } from "@/lib/sanitizeHtml";

describe("errors catalog", () => {
  it("retourne les messages français pour tous les statuts HTTP courants", () => {
    expect(getErrorByHttpStatus(400)).toBe(ERROR_MESSAGES.HTTP_400);
    expect(getErrorByHttpStatus(401)).toBe(ERROR_MESSAGES.HTTP_401);
    expect(getErrorByHttpStatus(403)).toBe(ERROR_MESSAGES.HTTP_403);
    expect(getErrorByHttpStatus(404)).toBe(ERROR_MESSAGES.HTTP_404);
    expect(getErrorByHttpStatus(408)).toBe(ERROR_MESSAGES.HTTP_408);
    expect(getErrorByHttpStatus(409)).toBe(ERROR_MESSAGES.HTTP_409);
    expect(getErrorByHttpStatus(422)).toBe(ERROR_MESSAGES.HTTP_422);
    expect(getErrorByHttpStatus(429)).toBe(ERROR_MESSAGES.HTTP_429);
    expect(getErrorByHttpStatus(500)).toBe(ERROR_MESSAGES.HTTP_500);
    expect(getErrorByHttpStatus(502)).toBe(ERROR_MESSAGES.HTTP_502);
    expect(getErrorByHttpStatus(503)).toBe(ERROR_MESSAGES.HTTP_503);
    expect(getErrorByHttpStatus(504)).toBe(ERROR_MESSAGES.HTTP_504);
    expect(getErrorByHttpStatus(599)).toBe(ERROR_MESSAGES.HTTP_500);
    expect(getErrorByHttpStatus(418)).toBe(ERROR_MESSAGES.HTTP_400);
    expect(getErrorByHttpStatus(200)).toBe(ERROR_MESSAGES.UNKNOWN_ERROR);
  });

  it("retourne le message RGPD neutre pour les identifiants incorrects", () => {
    expect(getErrorByCode("AUTH_INVALID_CREDENTIALS")).toBe(
      "L'adresse e-mail ou le mot de passe est incorrect."
    );
  });

  it("retourne les messages d'erreur par code", () => {
    expect(getErrorByCode("AUTH_EMAIL_REQUIRED")).toContain("e-mail");
    expect(getErrorByCode("AUTH_PASSWORD_REQUIRED")).toContain("mot de passe");
  });

  it("valide le format d'e-mail", () => {
    expect(isValidEmailFormat("contact@cgaudiovisuel.fr")).toBe(true);
    expect(isValidEmailFormat("")).toBe(false);
    expect(isValidEmailFormat("pas-un-email")).toBe(false);
    expect(isValidEmailFormat("a@b")).toBe(false);
  });
});

describe("sanitizeHtml", () => {
  it("supprime les scripts, iframes et handlers inline XSS", () => {
    const dirty =
      `<p>Bonjour</p><script>alert(1)</script><iframe src="https://evil.com"></iframe><img src=x onerror="alert(2)"><strong onclick="steal()">Gras</strong>`;
    const clean = sanitizeHtml(dirty);
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("alert(");
    expect(clean).not.toContain("<iframe");
    expect(clean).not.toContain("onerror");
    expect(clean).not.toContain("onclick");
    expect(clean).toContain("<p>Bonjour</p>");
    expect(clean).toContain("<strong>Gras</strong>");
  });

  it("neutralise les liens javascript: et sécurise les liens https:", () => {
    expect(sanitizeHtml(`<a href="javascript:alert(1)">X</a>`)).toBe("<a>X</a>");
    expect(sanitizeHtml(`<a>Vide</a>`)).toBe("<a>Vide</a>");
    expect(sanitizeHtml(`<a href="https://cgaudiovisuel.fr">Site</a>`)).toBe(
      `<a href="https://cgaudiovisuel.fr" rel="noopener noreferrer nofollow" target="_blank">Site</a>`
    );
    expect(sanitizeHtml(`<custom>ok</custom><br><hr>`)).toBe("ok<br /><hr />");
  });

  it("gère null, undefined et chaîne vide", () => {
    expect(sanitizeHtml(null)).toBe("");
    expect(sanitizeHtml(undefined)).toBe("");
    expect(sanitizeHtml("")).toBe("");
  });
});
