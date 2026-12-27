import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ADMIN_PAGES } from "@/lib/permissions";

const mockGetVerifiedAdminUser = vi.fn();
const mockCreateClient = vi.fn();

vi.mock("@/lib/adminAuth", () => ({
  ADMIN_SESSION_COOKIE: "cg_admin_token",
  getVerifiedAdminUser: (...args: unknown[]) => mockGetVerifiedAdminUser(...args),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: (...args: unknown[]) => mockCreateClient(...args),
}));

import {
  extractRequestToken,
  getUserProfileFromDb,
  requireAdminSession,
  sanitizePermissions,
} from "@/lib/serverPermissions";

const ORIGINAL_ENV = { ...process.env };

function makeFakeDb(params: {
  roleRow: {
    user_id: string;
    role_code: string;
    display_name: string;
    is_active: boolean;
    created_at: string;
  } | null;
  authUser: {
    email?: string;
    created_at?: string;
    last_sign_in_at?: string | null;
    email_confirmed_at?: string | null;
    user_metadata?: Record<string, unknown>;
  } | null;
  permRows?: { page_id: string }[];
}): SupabaseClient {
  return {
    from: (table: string) => {
      if (table === "user_roles") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: params.roleRow }),
            }),
          }),
        };
      }
      return {
        select: () => ({
          eq: async () => ({ data: params.permRows ?? [] }),
        }),
      };
    },
    auth: {
      admin: {
        getUserById: async () => ({ data: { user: params.authUser } }),
      },
    },
  } as unknown as SupabaseClient;
}

describe("serverPermissions", () => {
  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.clearAllMocks();
  });

  it("extrait le jeton depuis Authorization Bearer ou depuis le cookie", () => {
    const reqBearer = new NextRequest("http://localhost/api/admin/me", {
      headers: { Authorization: "Bearer tok-123" },
    });
    expect(extractRequestToken(reqBearer)).toBe("tok-123");

    const reqCookie = new NextRequest("http://localhost/api/admin/me", {
      headers: { cookie: "cg_admin_token=cookie-456" },
    });
    expect(extractRequestToken(reqCookie)).toBe("cookie-456");

    const reqEmpty = new NextRequest("http://localhost/api/admin/me");
    expect(extractRequestToken(reqEmpty)).toBeNull();
  });

  it("filtre et dédoublonne uniquement les permissions valides", () => {
    expect(sanitizePermissions("invalid")).toEqual([]);
    expect(
      sanitizePermissions(["dashboard", "fake-page", "dashboard", 123, "logs"])
    ).toEqual(["dashboard", "logs"]);
  });

  it("retourne tous les droits pour un super_admin", async () => {
    const db = makeFakeDb({
      roleRow: {
        user_id: "owner-1",
        role_code: "super_admin",
        display_name: "CG Studio",
        is_active: true,
        created_at: "2026-01-01T00:00:00Z",
      },
      authUser: {
        email: "owner@cgaudiovisuel.fr",
        created_at: "2026-01-01T00:00:00Z",
      },
    });

    const profile = await getUserProfileFromDb(db, "owner-1");
    expect(profile?.role).toBe("super_admin");
    expect(profile?.hasPassword).toBe(true);
    expect(profile?.permissions).toEqual(ADMIN_PAGES.map((p) => p.id));
  });

  it("retourne uniquement les pages autorisées pour un member (0 par défaut)", async () => {
    const db = makeFakeDb({
      roleRow: {
        user_id: "m-1",
        role_code: "member",
        display_name: "",
        is_active: true,
        created_at: "2026-02-01T00:00:00Z",
      },
      authUser: {
        email: "camille@exemple.fr",
        user_metadata: { name: "Camille" },
        last_sign_in_at: null,
        email_confirmed_at: null,
      },
      permRows: [{ page_id: "dashboard" }, { page_id: "inconnu" }],
    });

    const profile = await getUserProfileFromDb(db, "m-1");
    expect(profile?.name).toBe("Camille");
    expect(profile?.role).toBe("member");
    expect(profile?.hasPassword).toBe(false);
    expect(profile?.permissions).toEqual(["dashboard"]);
  });

  it("refuse requireAdminSession si session absente ou env serveur manquant", async () => {
    const req = new NextRequest("http://localhost/api/admin/me");

    mockGetVerifiedAdminUser.mockResolvedValueOnce(null);
    const unauth = await requireAdminSession(req);
    expect(unauth).toEqual({
      ok: false,
      status: 401,
      error: "Session invalide ou expirée.",
    });

    mockGetVerifiedAdminUser.mockResolvedValueOnce({
      id: "u-1",
      email: "a@b.fr",
    });
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    const noEnv = await requireAdminSession(req);
    expect(noEnv.ok).toBe(false);
    if (!noEnv.ok) expect(noEnv.status).toBe(500);
  });

  it("vérifie le statut actif et les droits par page dans requireAdminSession", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";
    const req = new NextRequest("http://localhost/api/admin/users", {
      headers: { Authorization: "Bearer valid" },
    });

    mockGetVerifiedAdminUser.mockResolvedValue({
      id: "u-2",
      email: "member@test.fr",
    });

    // Compte désactivé
    mockCreateClient.mockReturnValueOnce(
      makeFakeDb({
        roleRow: {
          user_id: "u-2",
          role_code: "member",
          display_name: "Test",
          is_active: false,
          created_at: "2026-01-01T00:00:00Z",
        },
        authUser: { email: "member@test.fr" },
      })
    );
    const disabled = await requireAdminSession(req);
    expect(disabled.ok).toBe(false);
    if (!disabled.ok) expect(disabled.status).toBe(403);

    // Droit refusé
    mockCreateClient.mockReturnValueOnce(
      makeFakeDb({
        roleRow: {
          user_id: "u-2",
          role_code: "member",
          display_name: "Test",
          is_active: true,
          created_at: "2026-01-01T00:00:00Z",
        },
        authUser: { email: "member@test.fr" },
        permRows: [{ page_id: "dashboard" }],
      })
    );
    const forbidden = await requireAdminSession(req, "reglages");
    expect(forbidden.ok).toBe(false);
    if (!forbidden.ok) expect(forbidden.status).toBe(403);

    // Accès autorisé
    mockCreateClient.mockReturnValueOnce(
      makeFakeDb({
        roleRow: {
          user_id: "u-2",
          role_code: "member",
          display_name: "Test",
          is_active: true,
          created_at: "2026-01-01T00:00:00Z",
        },
        authUser: { email: "member@test.fr" },
        permRows: [{ page_id: "dashboard" }],
      })
    );
    const allowed = await requireAdminSession(req, "dashboard");
    expect(allowed.ok).toBe(true);
  });
});
