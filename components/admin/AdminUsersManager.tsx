"use client";

import { useEffect, useState } from "react";
import {
  KeyRound,
  Lock,
  Plus,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  ADMIN_PAGES,
  ADMIN_USERS_STORAGE_KEY,
  DEFAULT_ADMIN_USERS,
  createMemberUser,
  getGroupPageIds,
  toggleUserPermission,
  type AdminPageDef,
  type AdminPageId,
  type AdminUserRecord,
} from "@/lib/permissions";

type UsersSubTab = "list" | "access";

const GROUPS: readonly AdminPageDef["group"][] = [
  "Portfolio",
  "Activité",
  "Autre",
  "Système",
];

function loadInitialUsers(): AdminUserRecord[] {
  if (typeof window === "undefined") return [...DEFAULT_ADMIN_USERS];
  try {
    const raw = window.localStorage.getItem(ADMIN_USERS_STORAGE_KEY);
    if (!raw) return [...DEFAULT_ADMIN_USERS];
    const parsed = JSON.parse(raw) as AdminUserRecord[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : [...DEFAULT_ADMIN_USERS];
  } catch {
    return [...DEFAULT_ADMIN_USERS];
  }
}

export function AdminUsersManager() {
  const [subTab, setSubTab] = useState<UsersSubTab>("list");
  const [users, setUsers] = useState<AdminUserRecord[]>([...DEFAULT_ADMIN_USERS]);
  const [selectedUserId, setSelectedUserId] = useState<string>(
    DEFAULT_ADMIN_USERS[0].id
  );

  // Modale ajout utilisateur
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const loaded = loadInitialUsers();
      setUsers(loaded);
      setSelectedUserId(loaded[0]?.id ?? DEFAULT_ADMIN_USERS[0].id);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(t);
  }, [feedback]);

  useEffect(() => {
    if (!modalError) return;
    const t = setTimeout(() => setModalError(null), 4500);
    return () => clearTimeout(t);
  }, [modalError]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsModalOpen(false);
        setModalError(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen]);

  const persistUsers = (next: AdminUserRecord[]) => {
    setUsers(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(ADMIN_USERS_STORAGE_KEY, JSON.stringify(next));
    }
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    const trimmedEmail = newEmail.trim().toLowerCase();
    if (!trimmedName || !trimmedEmail) {
      setModalError("Merci de renseigner le nom et l'e-mail.");
      return;
    }
    if (users.some((u) => u.email.toLowerCase() === trimmedEmail)) {
      setModalError("Un utilisateur avec cet e-mail existe déjà.");
      return;
    }

    const created = createMemberUser({
      id: `user-${Date.now()}`,
      name: trimmedName,
      email: trimmedEmail,
    });
    const next = [...users, created];
    persistUsers(next);
    setSelectedUserId(created.id);
    setNewName("");
    setNewEmail("");
    setModalError(null);
    setIsModalOpen(false);
    setFeedback(
      `${created.name} créé avec 0 accès par défaut. Configurez ses pages dans « Accès aux pages ».`
    );
  };

  const handleToggleActive = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target || target.role === "super_admin") return;
    const next = users.map((u) =>
      u.id === userId ? { ...u, isActive: !u.isActive } : u
    );
    persistUsers(next);
  };

  const handleDeleteUser = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target || target.role === "super_admin") return;
    const next = users.filter((u) => u.id !== userId);
    persistUsers(next);
    if (selectedUserId === userId) {
      setSelectedUserId(next[0]?.id ?? "");
    }
    setFeedback(`Utilisateur « ${target.name} » supprimé.`);
  };

  const handleTogglePermission = (userId: string, pageId: AdminPageId) => {
    const next = users.map((u) =>
      u.id === userId ? toggleUserPermission(u, pageId) : u
    );
    persistUsers(next);
  };

  const handleSetPermissions = (
    userId: string,
    pageIds: readonly AdminPageId[]
  ) => {
    const next = users.map((u) =>
      u.id === userId && u.role !== "super_admin"
        ? { ...u, permissions: [...pageIds] }
        : u
    );
    persistUsers(next);
  };

  const selectedUser =
    users.find((u) => u.id === selectedUserId) ?? users[0] ?? null;

  return (
    <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-12">
      {/* Sous-navigation latérale (2 sous-onglets) */}
      <aside className="flex flex-col gap-1.5 border border-cg-shellstone bg-cg-white p-3 lg:col-span-3">
        <p className="px-2.5 pb-1 text-[10px] font-semibold tracking-[0.18em] text-cg-muted uppercase">
          Gestion d&apos;équipe
        </p>

        <button
          type="button"
          onClick={() => setSubTab("list")}
          className={`flex cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left text-xs font-semibold uppercase transition-colors ${
            subTab === "list"
              ? "border-l-2 border-cg-quicksand bg-cg-royale text-cg-white"
              : "text-cg-ink hover:bg-cg-swan hover:text-cg-royale"
          }`}
        >
          <Users className="h-4 w-4 shrink-0" />
          Utilisateurs ({users.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab("access")}
          className={`flex cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left text-xs font-semibold uppercase transition-colors ${
            subTab === "access"
              ? "border-l-2 border-cg-quicksand bg-cg-royale text-cg-white"
              : "text-cg-ink hover:bg-cg-swan hover:text-cg-royale"
          }`}
        >
          <KeyRound className="h-4 w-4 shrink-0" />
          Accès aux pages
        </button>

        <div className="mt-auto border-t border-cg-shellstone/70 pt-3 text-[11px] leading-relaxed text-cg-muted">
          Tout nouvel utilisateur démarre avec{" "}
          <strong className="text-cg-black">zéro accès</strong>. Affectez
          uniquement les pages nécessaires.
        </div>
      </aside>

      {/* Contenu principal */}
      <div className="flex min-h-0 flex-col border border-cg-shellstone bg-cg-white p-5 lg:col-span-9">
        {feedback && (
          <div className="mb-4 flex items-center justify-between border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900">
            <span>{feedback}</span>
            <button type="button" onClick={() => setFeedback(null)}>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* ===== SOUS-ONGLET 1 : LISTE & AJOUT ===== */}
        {subTab === "list" && (
          <div className="flex min-h-0 flex-1 flex-col space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cg-shellstone/70 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-cg-black">
                  Utilisateurs administrateurs
                </h2>
                <p className="text-xs text-cg-muted">
                  1 instance Supabase dédiée par client : le Super Admin garde
                  le contrôle total.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setIsModalOpen(true);
                }}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-cg-royale px-4 text-[11px] font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Ajouter
              </button>
            </div>

            <div className="min-h-0 flex-1 divide-y divide-cg-shellstone overflow-y-auto border border-cg-shellstone">
              {users.map((user) => {
                const isOwner = user.role === "super_admin";
                return (
                  <div
                    key={user.id}
                    className="flex flex-col justify-between gap-3 bg-cg-white p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-cg-black">
                          {user.name}
                        </p>
                        {isOwner ? (
                          <span className="inline-flex items-center gap-1 bg-cg-royale px-2 py-0.5 text-[9px] font-semibold tracking-[0.12em] text-cg-quicksand uppercase">
                            <Shield className="h-3 w-3" />
                            Super Admin
                          </span>
                        ) : (
                          <span className="bg-cg-swan px-2 py-0.5 text-[9px] font-semibold tracking-[0.1em] text-cg-ink uppercase tabular-nums">
                            {user.permissions.length} page
                            {user.permissions.length > 1 ? "s" : ""} autorisée
                            {user.permissions.length > 1 ? "s" : ""}
                          </span>
                        )}
                        {!user.isActive && (
                          <span className="bg-red-50 px-2 py-0.5 text-[9px] font-semibold text-red-700 uppercase">
                            Désactivé
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-cg-muted">
                        {user.email}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUserId(user.id);
                          setSubTab("access");
                        }}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-cg-shellstone bg-cg-white px-3 text-[10px] font-semibold text-cg-royale uppercase transition-colors hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white"
                      >
                        <KeyRound className="h-3 w-3" />
                        Accès
                      </button>

                      {!isOwner && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(user.id)}
                            className="h-8 cursor-pointer border border-cg-shellstone px-2.5 text-[10px] font-semibold text-cg-ink uppercase transition-colors hover:border-cg-black"
                          >
                            {user.isActive ? "Désactiver" : "Activer"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(user.id)}
                            title="Supprimer"
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-red-200 text-red-700 transition-colors hover:border-red-700 hover:bg-red-700 hover:text-cg-white"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ===== SOUS-ONGLET 2 : AFFECTATION AUX PAGES ===== */}
        {subTab === "access" && selectedUser && (
          <div className="flex min-h-0 flex-1 flex-col space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cg-shellstone/70 pb-3">
              <div className="flex flex-wrap items-center gap-2">
                {users.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setSelectedUserId(u.id)}
                    className={`h-8 cursor-pointer border px-3 text-xs font-semibold transition-colors ${
                      selectedUser.id === u.id
                        ? "border-cg-royale bg-cg-royale text-cg-white"
                        : "border-cg-shellstone bg-cg-swan/40 text-cg-ink hover:border-cg-royale"
                    }`}
                  >
                    {u.name}
                  </button>
                ))}
              </div>

              {selectedUser.role !== "super_admin" && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleSetPermissions(
                        selectedUser.id,
                        getGroupPageIds("Portfolio").filter(
                          (id) => id !== "configuration"
                        )
                      )
                    }
                    className="h-7 cursor-pointer border border-cg-shellstone px-2 text-[10px] font-semibold text-cg-ink uppercase hover:border-cg-royale"
                  >
                    Portfolio seul
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleSetPermissions(
                        selectedUser.id,
                        getGroupPageIds("Activité")
                      )
                    }
                    className="h-7 cursor-pointer border border-cg-shellstone px-2 text-[10px] font-semibold text-cg-ink uppercase hover:border-cg-royale"
                  >
                    Activité seule
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetPermissions(selectedUser.id, [])}
                    className="h-7 cursor-pointer border border-red-200 px-2 text-[10px] font-semibold text-red-700 uppercase hover:bg-red-50"
                  >
                    Tout retirer
                  </button>
                </div>
              )}
            </div>

            {selectedUser.role === "super_admin" ? (
              <div className="flex flex-1 flex-col items-center justify-center border border-dashed border-cg-shellstone bg-cg-swan/30 p-8 text-center">
                <Lock className="h-7 w-7 text-cg-royale" />
                <p className="mt-2.5 text-sm font-semibold text-cg-black">
                  Accès complet verrouillé (Super Admin)
                </p>
                <p className="mt-1 max-w-md text-xs text-cg-muted">
                  Le propriétaire du site dispose automatiquement de tous les
                  droits (y compris <strong>Logs</strong> et{" "}
                  <strong>Réglages</strong>). Créez un utilisateur dans l&apos;onglet
                  « Utilisateurs » pour lui affecter des pages précises.
                </p>
              </div>
            ) : (
              <div className="grid min-h-0 flex-1 gap-3 overflow-y-auto sm:grid-cols-2">
                {GROUPS.map((group) => {
                  const pages = ADMIN_PAGES.filter((p) => p.group === group);
                  return (
                    <div
                      key={group}
                      className="border border-cg-shellstone bg-cg-swan/30 p-3.5"
                    >
                      <p className="mb-2.5 text-[10px] font-semibold tracking-[0.18em] text-cg-royale uppercase">
                        {group}
                      </p>
                      <div className="space-y-1.5">
                        {pages.map((page) => {
                          const checked = selectedUser.permissions.includes(
                            page.id
                          );
                          return (
                            <label
                              key={page.id}
                              className={`flex cursor-pointer items-center justify-between border px-3 py-2 text-xs transition-colors ${
                                checked
                                  ? "border-cg-royale bg-cg-royale text-cg-white"
                                  : "border-cg-shellstone bg-cg-white text-cg-ink hover:border-cg-royale"
                              }`}
                            >
                              <span className="font-medium">{page.label}</span>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  handleTogglePermission(
                                    selectedUser.id,
                                    page.id
                                  )
                                }
                                className="h-3.5 w-3.5 accent-cg-quicksand"
                              />
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modale d'ajout utilisateur */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/60 p-4 backdrop-blur-[1px]"
          onClick={() => {
            setIsModalOpen(false);
            setModalError(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md border border-cg-shellstone bg-cg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-cg-shellstone bg-cg-royale px-5 py-3.5 text-cg-white">
              <h3 className="text-xs font-semibold tracking-[0.16em] uppercase">
                Nouvel utilisateur admin
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsModalOpen(false);
                  setModalError(null);
                }}
                aria-label="Fermer"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-cg-white/80 hover:text-cg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4 p-5">
              {modalError && (
                <div className="flex items-start justify-between gap-2 border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                  <span>{modalError}</span>
                  <button
                    type="button"
                    onClick={() => setModalError(null)}
                    className="shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-ink uppercase">
                  Nom complet *
                </label>
                <input
                  required
                  autoFocus
                  type="text"
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    setModalError(null);
                  }}
                  placeholder="Ex : Camille Laurent"
                  className="mt-1.5 h-10 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-sm focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-ink uppercase">
                  Adresse e-mail *
                </label>
                <input
                  required
                  type="email"
                  value={newEmail}
                  onChange={(e) => {
                    setNewEmail(e.target.value);
                    setModalError(null);
                  }}
                  placeholder="camille@exemple.fr"
                  className="mt-1.5 h-10 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-sm focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                />
              </div>

              <p className="border-l-2 border-cg-quicksand bg-cg-swan/50 px-3 py-2 text-[11px] text-cg-muted">
                Par défaut, ce compte est créé avec{" "}
                <strong className="text-cg-black">aucun accès</strong>. Vous
                pourrez ensuite cocher ses pages dans{" "}
                <strong>Accès aux pages</strong>.
              </p>

              <div className="flex justify-end gap-2 border-t border-cg-shellstone pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setModalError(null);
                  }}
                  className="h-9 cursor-pointer border border-cg-shellstone px-4 text-xs font-semibold text-cg-ink uppercase hover:border-cg-black"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-cg-royale px-5 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase hover:bg-cg-sapphire"
                >
                  <Plus className="h-4 w-4" />
                  Créer (0 accès)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
