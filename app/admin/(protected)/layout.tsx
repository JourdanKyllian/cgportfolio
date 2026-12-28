"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  ChevronDown,
  FileText,
  FolderKanban,
  Gift,
  Handshake,
  History,
  Layers,
  Lock,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Tags,
  Users,
  X,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  DEFAULT_ADMIN_USERS,
  hasAdminPageAccess,
  type AdminPageId,
  type AdminUserRecord,
} from "@/lib/permissions";
import { Logo } from "@/components/Logo";
import { R2QuotaWidget } from "@/components/admin/R2QuotaWidget";
import {
  AdminSessionContext,
  buildCanAccess,
} from "@/components/admin/AdminSessionContext";

interface NavItem {
  readonly pageId: AdminPageId;
  readonly label: string;
  readonly href: string;
  readonly icon: typeof FolderKanban;
}

interface NavGroup {
  readonly label: string;
  readonly icon: typeof FolderKanban;
  readonly items: readonly NavItem[];
}

const NAV_GROUPS: readonly NavGroup[] = [
  {
    label: "Portfolio",
    icon: FolderKanban,
    items: [
      { pageId: "dashboard", label: "Projets", href: "/admin/dashboard", icon: FolderKanban },
      { pageId: "disciplines", label: "Catégories", href: "/admin/disciplines", icon: Tags },
      { pageId: "partenaires", label: "Sponsors", href: "/admin/partenaires", icon: Handshake },
      { pageId: "configuration", label: "Configuration", href: "/admin/configuration", icon: Settings },
    ],
  },
  {
    label: "Activité",
    icon: Briefcase,
    items: [
      { pageId: "activite", label: "Comptabilité", href: "/admin/activite", icon: Briefcase },
      { pageId: "prestations", label: "Prestations", href: "/admin/prestations", icon: Layers },
      { pageId: "cartes-cadeaux", label: "Cartes cadeaux", href: "/admin/cartes-cadeaux", icon: Gift },
      { pageId: "clients", label: "Clients", href: "/admin/clients", icon: Users },
      { pageId: "comptes-rendus", label: "Comptes-rendus", href: "/admin/comptes-rendus", icon: FileText },
    ],
  },
  {
    label: "Autre",
    icon: Layers,
    items: [{ pageId: "logs", label: "Logs", href: "/admin/logs", icon: History }],
  },
];

function resolveRequiredPageId(pathname: string): AdminPageId | null {
  if (pathname.startsWith("/admin/dashboard")) return "dashboard";
  if (pathname.startsWith("/admin/disciplines")) return "disciplines";
  if (pathname.startsWith("/admin/partenaires")) return "partenaires";
  if (pathname.startsWith("/admin/configuration")) return "configuration";
  if (pathname.startsWith("/admin/activite")) return "activite";
  if (pathname.startsWith("/admin/prestations")) return "prestations";
  if (pathname.startsWith("/admin/cartes-cadeaux")) return "cartes-cadeaux";
  if (pathname.startsWith("/admin/clients")) return "clients";
  if (pathname.startsWith("/admin/comptes-rendus")) return "comptes-rendus";
  if (pathname.startsWith("/admin/logs")) return "logs";
  // `/admin/reglages` reste accessible à tout compte actif pour "Mon profil"
  return null;
}

export default function AdminProtectedLayout({
  children,
}: {
  readonly children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const isLiveSupabase = isSupabaseConfigured() && Boolean(supabase);

  const [isAuthorized, setIsAuthorized] = useState(false);
  const [currentUser, setCurrentUser] = useState<AdminUserRecord>(
    DEFAULT_ADMIN_USERS[0]
  );
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({
    Portfolio: true,
    Activité: false,
    Autre: true,
  });

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    if (!supabase) return null;
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  }, []);

  useEffect(() => {
    if (!isLiveSupabase || !supabase) {
      router.replace("/admin/login");
      return;
    }

    let active = true;

    const checkAuth = async () => {
      const {
        data: { session },
      } = await supabase!.auth.getSession();

      if (!session) {
        router.replace("/admin/login");
        return;
      }

      try {
        const res = await fetch("/api/admin/me", {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: "no-store",
        });

        if (!res.ok) {
          await supabase!.auth.signOut();
          router.replace("/admin/login");
          return;
        }

        const data = (await res.json()) as { user?: AdminUserRecord };
        if (!active) return;

        if (!data.user || !data.user.isActive) {
          await supabase!.auth.signOut();
          router.replace("/admin/login");
          return;
        }

        setCurrentUser(data.user);
        setIsAuthorized(true);
      } catch {
        if (active) {
          router.replace("/admin/login");
        }
      }
    };

    void checkAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        void fetch("/api/admin/session", { method: "DELETE" });
        router.replace("/admin/login");
        return;
      }
      if (
        (event === "TOKEN_REFRESHED" || event === "SIGNED_IN") &&
        session?.access_token
      ) {
        void fetch("/api/admin/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ access_token: session.access_token }),
        });
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [isLiveSupabase, router]);

  const toggleGroup = (label: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const handleLogout = async () => {
    await fetch("/api/admin/session", { method: "DELETE" });
    if (supabase) await supabase.auth.signOut();
    router.replace("/admin/login");
  };

  if (!isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cg-swan text-xs font-semibold tracking-[0.2em] text-cg-muted uppercase">
        Chargement de l&apos;espace studio…
      </div>
    );
  }

  const canAccess = buildCanAccess(currentUser);
  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
      isLiveSupabase ? hasAdminPageAccess(currentUser, item.pageId) : true
    ),
  })).filter((group) => group.items.length > 0);

  const requiredPageId = resolveRequiredPageId(pathname);
  const isRouteForbidden =
    isLiveSupabase &&
    requiredPageId !== null &&
    !hasAdminPageAccess(currentUser, requiredPageId);

  const hasZeroAccess =
    isLiveSupabase &&
    currentUser.role !== "super_admin" &&
    currentUser.permissions.length === 0;

  return (
    <AdminSessionContext.Provider
      value={{
        user: currentUser,
        isLiveSupabase,
        getAccessToken,
        canAccess,
      }}
    >
      <div className="flex min-h-screen bg-cg-swan text-cg-ink">
        {/* Sidebar Desktop */}
        <aside
          className={`hidden shrink-0 flex-col justify-between border-r border-cg-shellstone bg-cg-white transition-all duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen ${
            isSidebarCollapsed ? "w-20" : "w-64"
          }`}
        >
          {/* Logo */}
          <div
            className={`flex items-center border-b border-cg-shellstone py-5 ${
              isSidebarCollapsed ? "justify-center px-3" : "justify-between px-5"
            }`}
          >
            {!isSidebarCollapsed ? (
              <div>
                <Logo />
                <p className="mt-1.5 text-[10px] font-semibold tracking-[0.2em] text-cg-royale uppercase">
                  Administration
                </p>
              </div>
            ) : (
              <Link
                href="/"
                title="Retour au site"
                className="flex h-9 w-11 items-center justify-center"
              >
                <img
                  src="/images/cg-logo.png"
                  alt="CG Audiovisuel"
                  className="h-8 w-auto object-contain"
                />
              </Link>
            )}
          </div>

          {/* Navigation groupée filtrée par permissions */}
          <nav
            aria-label="Menu administration"
            className="flex-1 space-y-4 overflow-y-auto px-3 py-4"
          >
            {visibleGroups.length === 0 ? (
              !isSidebarCollapsed && (
                <p className="px-2.5 text-[11px] leading-relaxed text-cg-muted">
                  Aucune section attribuée pour le moment.
                </p>
              )
            ) : (
              visibleGroups.map((group, groupIdx) => {
                const isGroupCollapsed = Boolean(collapsedGroups[group.label]);
                return (
                  <div key={group.label} className="space-y-1">
                    {!isSidebarCollapsed ? (
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.label)}
                        aria-expanded={!isGroupCollapsed}
                        className="flex w-full items-center justify-between px-2.5 py-1.5 text-[10px] font-semibold tracking-[0.2em] text-cg-muted uppercase transition-colors hover:text-cg-royale"
                      >
                        <span>{group.label}</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            isGroupCollapsed ? "rotate-0" : "rotate-180"
                          }`}
                        />
                      </button>
                    ) : (
                      groupIdx > 0 && (
                        <div className="mx-auto my-2 h-px w-8 bg-cg-shellstone" />
                      )
                    )}

                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
                        !isGroupCollapsed || isSidebarCollapsed
                          ? "grid-rows-[1fr] opacity-100"
                          : "pointer-events-none grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="space-y-0.5 pt-0.5">
                          {group.items.map((item) => {
                            const Icon = item.icon;
                            const active =
                              pathname === item.href ||
                              (item.href === "/admin/dashboard" &&
                                pathname.startsWith("/admin/dashboard/"));
                            return (
                              <Link
                                key={item.href}
                                href={item.href}
                                title={isSidebarCollapsed ? item.label : undefined}
                                tabIndex={!isGroupCollapsed || isSidebarCollapsed ? 0 : -1}
                                className={`flex items-center transition-colors ${
                                  isSidebarCollapsed
                                    ? "justify-center p-2.5"
                                    : "gap-3 px-3 py-2"
                                } text-xs font-semibold tracking-[0.06em] uppercase ${
                                  active
                                    ? "border-l-2 border-cg-quicksand bg-cg-royale text-cg-white"
                                    : "text-cg-ink/80 hover:bg-cg-swan hover:text-cg-royale"
                                }`}
                              >
                                <Icon className="h-4 w-4 shrink-0" />
                                {!isSidebarCollapsed && <span>{item.label}</span>}
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </nav>

          {/* Pied de sidebar : Quota R2 + Réduire + Réglages + Déconnexion */}
          <div className="space-y-1.5 border-t border-cg-shellstone p-3">
            {(!isLiveSupabase || canAccess("reglages")) && (
              <R2QuotaWidget collapsed={isSidebarCollapsed} />
            )}

            <button
              type="button"
              onClick={() => setIsSidebarCollapsed((p) => !p)}
              className={`flex w-full items-center text-xs font-medium text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-ink ${
                isSidebarCollapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2"
              }`}
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <>
                  <PanelLeftClose className="h-4 w-4" />
                  <span>Réduire</span>
                </>
              )}
            </button>

            <Link
              href="/admin/reglages"
              title={isSidebarCollapsed ? "Réglages" : undefined}
              className={`flex w-full items-center text-xs font-semibold tracking-[0.06em] uppercase transition-colors ${
                pathname === "/admin/reglages"
                  ? "border-l-2 border-cg-quicksand bg-cg-royale text-cg-white"
                  : "text-cg-ink/80 hover:bg-cg-swan hover:text-cg-royale"
              } ${isSidebarCollapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2"}`}
            >
              <Settings className="h-4 w-4 shrink-0" />
              {!isSidebarCollapsed && (
                <span>
                  {isLiveSupabase && !canAccess("reglages")
                    ? "Mon profil"
                    : "Réglages"}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              title={isSidebarCollapsed ? "Déconnexion" : undefined}
              className={`flex w-full items-center text-xs font-semibold tracking-[0.08em] text-red-700 uppercase transition-colors hover:bg-red-50 ${
                isSidebarCollapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2"
              }`}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!isSidebarCollapsed && <span>Déconnexion</span>}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header Mobile */}
          <header className="flex items-center justify-between border-b border-cg-shellstone bg-cg-white px-5 py-4 lg:hidden">
            <Logo />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((p) => !p)}
              aria-label="Menu"
              className="inline-flex h-10 w-10 items-center justify-center border border-cg-shellstone text-cg-black"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </header>

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out lg:hidden ${
              mobileMenuOpen
                ? "grid-rows-[1fr] border-b border-cg-shellstone opacity-100"
                : "pointer-events-none grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="overflow-hidden bg-cg-white">
              <nav className="space-y-4 p-4">
                {visibleGroups.map((group) => (
                  <div key={group.label} className="space-y-1">
                    <p className="px-2 text-[10px] font-semibold tracking-[0.18em] text-cg-muted uppercase">
                      {group.label}
                    </p>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-3 px-3 py-2 text-xs font-semibold uppercase ${
                            active ? "bg-cg-royale text-cg-white" : "text-cg-ink"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                ))}
                <Link
                  href="/admin/reglages"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 border-t border-cg-shellstone px-3 pt-3 text-xs font-semibold uppercase text-cg-ink"
                >
                  <Settings className="h-4 w-4" />
                  {isLiveSupabase && !canAccess("reglages")
                    ? "Mon profil"
                    : "Réglages"}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 px-3 py-2 text-xs font-semibold text-red-700 uppercase"
                >
                  <LogOut className="h-4 w-4" />
                  Déconnexion
                </button>
              </nav>
            </div>
          </div>

          <main className="flex-1 p-5 sm:p-8 lg:p-10">
            {isRouteForbidden ? (
              <div className="mx-auto flex max-w-lg flex-col items-center justify-center border border-cg-shellstone bg-cg-white p-10 text-center">
                <span className="inline-flex h-12 w-12 items-center justify-center bg-cg-swan text-cg-royale">
                  <Lock className="h-6 w-6" />
                </span>
                <h1 className="mt-4 text-lg font-semibold text-cg-black">
                  {hasZeroAccess
                    ? "Aucun accès attribué pour le moment"
                    : "Accès non autorisé"}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-cg-muted">
                  {hasZeroAccess
                    ? "Votre compte est bien connecté, mais le propriétaire du studio ne vous a pas encore attribué de section."
                    : "Vous n'avez pas l'autorisation d'accéder à cette page."}
                </p>
                <Link
                  href="/admin/reglages"
                  className="mt-6 inline-flex h-10 items-center bg-cg-royale px-5 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
                >
                  Accéder à mon profil
                </Link>
              </div>
            ) : (
              children
            )}
          </main>
        </div>
      </div>
    </AdminSessionContext.Provider>
  );
}
