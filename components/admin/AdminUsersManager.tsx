"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  UserCircle2,
  UserPlus,
  X,
} from "lucide-react";
import {
  ADMIN_PAGES,
  ADMIN_USERS_STORAGE_KEY,
  DEFAULT_ADMIN_USERS,
  createMemberUser,
  getGroupPageIds,
  type AdminPageDef,
  type AdminPageId,
  type AdminUserRecord,
} from "@/lib/permissions";
import { getErrorByCode } from "@/lib/errors";
import {
  evaluatePassword,
  generateSecurePassword,
} from "@/lib/passwordPolicy";
import { FormErrorSlot } from "@/components/ui/FormErrorSlot";
import { supabase } from "@/lib/supabase";
import { useAdminSession } from "@/components/admin/AdminSessionContext";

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

function samePermissions(
  a: readonly AdminPageId[],
  b: readonly AdminPageId[]
): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((id) => setA.has(id));
}

export function AdminProfilePanel() {
  const { user: currentUser, isLiveSupabase } = useAdminSession();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentError, setCurrentError] = useState<string | null>(null);
  const [newError, setNewError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const evaluation = evaluatePassword(newPassword);

  useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => setFeedback(null), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  const handleGeneratePassword = () => {
    const generated = generateSecurePassword(16);
    setNewPassword(generated);
    setConfirmPassword(generated);
    setShowNew(true);
    setShowConfirm(true);
    setNewError(null);
    setConfirmError(null);
  };

  const handleSaveProfilePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCurrentError(null);
    setNewError(null);
    setConfirmError(null);
    setFeedback(null);

    // 1. Vérifie d'abord la présence et l'exactitude du mot de passe actuel
    if (!currentPassword.trim()) {
      setCurrentError(getErrorByCode("AUTH_CURRENT_PASSWORD_INVALID"));
      return;
    }

    if (isLiveSupabase && supabase) {
      setIsSubmitting(true);
      try {
        const { error: checkError } = await supabase.auth.signInWithPassword({
          email: currentUser.email,
          password: currentPassword,
        });
        if (checkError) {
          setCurrentError(getErrorByCode("AUTH_CURRENT_PASSWORD_INVALID"));
          return;
        }

        // 2. Seulement si le mot de passe actuel est bon : contrôle CNIL du nouveau
        if (!evaluation.isValid) {
          setNewError(
            evaluation.firstError ?? getErrorByCode("AUTH_PASSWORD_WEAK")
          );
          return;
        }
        if (newPassword === currentPassword) {
          setNewError(getErrorByCode("AUTH_PASSWORD_SAME"));
          return;
        }
        if (newPassword !== confirmPassword) {
          setConfirmError(getErrorByCode("AUTH_PASSWORD_MISMATCH"));
          return;
        }

        const { error: updateError } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (updateError) {
          setError(
            updateError.message || "Impossible de mettre à jour le mot de passe."
          );
          return;
        }

        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setShowCurrent(false);
        setShowNew(false);
        setShowConfirm(false);
        setFeedback("Votre mot de passe conforme CNIL a bien été mis à jour.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Mode local (aperçu sans Supabase)
    if (!evaluation.isValid) {
      setNewError(
        evaluation.firstError ?? getErrorByCode("AUTH_PASSWORD_WEAK")
      );
      return;
    }
    if (newPassword === currentPassword) {
      setNewError(getErrorByCode("AUTH_PASSWORD_SAME"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setConfirmError(getErrorByCode("AUTH_PASSWORD_MISMATCH"));
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrent(false);
    setShowNew(false);
    setShowConfirm(false);
    setFeedback(
      "Mot de passe conforme CNIL vérifié (aperçu local sans Supabase)."
    );
  };

  const handleSendSelfReset = async () => {
    setError(null);
    if (isLiveSupabase && supabase) {
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        currentUser.email,
        { redirectTo: `${origin}/admin/login` }
      );
      if (resetError) {
        setError(resetError.message || "Échec de l'envoi de l'e-mail.");
        return;
      }
      setFeedback(`E-mail de réinitialisation envoyé à ${currentUser.email}.`);
      return;
    }

    setFeedback(
      `E-mail de réinitialisation simulé pour ${currentUser.email}.`
    );
  };

  const strengthColor =
    evaluation.score === 4
      ? "bg-emerald-600"
      : evaluation.score === 3
        ? "bg-amber-500"
        : evaluation.score === 2
          ? "bg-orange-500"
          : "bg-red-600";

  return (
    <div className="mx-auto w-full max-w-4xl flex-1 space-y-4">
      <section className="border border-cg-shellstone bg-cg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cg-shellstone bg-cg-swan/50 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center bg-cg-royale text-cg-quicksand">
              <UserCircle2 className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-cg-black">
                  {currentUser.name}
                </h2>
                {currentUser.role === "super_admin" && (
                  <span className="inline-flex items-center gap-1 bg-cg-royale px-2 py-0.5 text-[9px] font-semibold tracking-[0.12em] text-cg-quicksand uppercase">
                    <Shield className="h-3 w-3" />
                    Super Admin
                  </span>
                )}
              </div>
              <p className="text-xs text-cg-muted">{currentUser.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleSendSelfReset()}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-cg-shellstone bg-cg-white px-3 text-[10px] font-semibold text-cg-royale uppercase transition-colors hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white"
          >
            <Mail className="h-3 w-3" />
            Recevoir un lien par e-mail
          </button>
        </div>

        <div className="space-y-3 p-5 sm:p-6">
          <form
            noValidate
            onSubmit={(e) => void handleSaveProfilePassword(e)}
            className="space-y-3"
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="profile-current-password"
                  className="block text-[10px] font-semibold tracking-[0.14em] text-cg-ink uppercase"
                >
                  Mot de passe actuel *
                </label>
                <div
                  className={`mt-1.5 flex items-center border bg-cg-swan/40 focus-within:bg-cg-white ${
                    currentError
                      ? "border-red-500 bg-red-50/40 focus-within:border-red-600"
                      : "border-cg-shellstone focus-within:border-cg-royale"
                  }`}
                >
                  <input
                    id="profile-current-password"
                    type={showCurrent ? "text" : "password"}
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      if (currentError) setCurrentError(null);
                      if (error) setError(null);
                    }}
                    placeholder="Mot de passe actuel"
                    className="h-10 flex-1 bg-transparent px-3 text-sm focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((prev) => !prev)}
                    aria-label={
                      showCurrent ? "Masquer le mot de passe" : "Afficher le mot de passe"
                    }
                    className="inline-flex h-10 w-9 cursor-pointer items-center justify-center text-cg-muted hover:text-cg-royale"
                  >
                    {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <FormErrorSlot message={currentError} className="mt-1" />
              </div>

              <div>
                <label
                  htmlFor="profile-new-password"
                  className="block text-[10px] font-semibold tracking-[0.14em] text-cg-ink uppercase"
                >
                  Nouveau mot de passe *
                </label>
                <div
                  className={`mt-1.5 flex items-center border bg-cg-swan/40 focus-within:bg-cg-white ${
                    newError
                      ? "border-red-500 bg-red-50/40 focus-within:border-red-600"
                      : "border-cg-shellstone focus-within:border-cg-royale"
                  }`}
                >
                  <input
                    id="profile-new-password"
                    type={showNew ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (newError) setNewError(null);
                      if (error) setError(null);
                    }}
                    placeholder="Min. 12 caractères"
                    className="h-10 flex-1 bg-transparent px-3 text-sm focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((prev) => !prev)}
                    aria-label={
                      showNew ? "Masquer le mot de passe" : "Afficher le mot de passe"
                    }
                    className="inline-flex h-10 w-9 cursor-pointer items-center justify-center text-cg-muted hover:text-cg-royale"
                  >
                    {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <FormErrorSlot message={newError} className="mt-1" />
              </div>

              <div>
                <label
                  htmlFor="profile-confirm-password"
                  className="block text-[10px] font-semibold tracking-[0.14em] text-cg-ink uppercase"
                >
                  Confirmer le nouveau *
                </label>
                <div
                  className={`mt-1.5 flex items-center border bg-cg-swan/40 focus-within:bg-cg-white ${
                    confirmError
                      ? "border-red-500 bg-red-50/40 focus-within:border-red-600"
                      : "border-cg-shellstone focus-within:border-cg-royale"
                  }`}
                >
                  <input
                    id="profile-confirm-password"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (confirmError) setConfirmError(null);
                      if (error) setError(null);
                    }}
                    placeholder="Répéter le mot de passe"
                    className="h-10 flex-1 bg-transparent px-3 text-sm focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={
                      showConfirm ? "Masquer le mot de passe" : "Afficher le mot de passe"
                    }
                    className="inline-flex h-10 w-9 cursor-pointer items-center justify-center text-cg-muted hover:text-cg-royale"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <FormErrorSlot message={confirmError} className="mt-1" />
              </div>
            </div>

            {/* Aide à la création conforme CNIL / RGPD */}
            <div className="border border-cg-shellstone bg-cg-swan/35 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-[10px] font-semibold tracking-[0.14em] text-cg-royale uppercase">
                    Conformité CNIL / RGPD
                  </span>
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {[1, 2, 3, 4].map((step) => (
                      <span
                        key={step}
                        className={`h-1.5 w-6 transition-colors ${
                          evaluation.score >= step
                            ? strengthColor
                            : "bg-cg-shellstone"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-medium text-cg-muted">
                    {evaluation.strengthLabel}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleGeneratePassword}
                  className="inline-flex h-7 cursor-pointer items-center gap-1.5 border border-cg-shellstone bg-cg-white px-2.5 text-[10px] font-semibold text-cg-royale uppercase transition-colors hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white"
                >
                  <RefreshCw className="h-3 w-3" />
                  Générer un mot de passe fort
                </button>
              </div>

              <ul className="mt-2.5 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {evaluation.rules.map((rule) => (
                  <li
                    key={rule.id}
                    className={`flex items-center gap-1.5 text-[11px] ${
                      rule.passed
                        ? "font-medium text-emerald-800"
                        : "text-cg-muted"
                    }`}
                  >
                    <Check
                      className={`h-3.5 w-3.5 shrink-0 ${
                        rule.passed ? "text-emerald-600" : "text-cg-shellstone"
                      }`}
                    />
                    <span>{rule.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cg-shellstone/70 pt-3">
              <div className="min-h-[1.25rem] flex-1">
                {feedback ? (
                  <p className="text-xs font-medium text-emerald-800">
                    {feedback}
                  </p>
                ) : (
                  <FormErrorSlot message={error} />
                )}
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 bg-cg-royale px-5 text-[11px] font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" />
                {isSubmitting ? "Vérification…" : "Mettre à jour"}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}

export function AdminUsersManager() {
  const { user: currentUser, isLiveSupabase, getAccessToken } =
    useAdminSession();
  const [users, setUsers] = useState<AdminUserRecord[]>([...DEFAULT_ADMIN_USERS]);
  const [isLoading, setIsLoading] = useState(isLiveSupabase);
  const [isBusy, setIsBusy] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  // État brouillon de la fiche utilisateur ouverte
  const [draftPermissions, setDraftPermissions] = useState<AdminPageId[]>([]);
  const [draftPassword, setDraftPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Modales
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [pendingDeleteUser, setPendingDeleteUser] =
    useState<AdminUserRecord | null>(null);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const authFetch = async (url: string, init?: RequestInit) => {
    const token = await getAccessToken();
    const headers = new Headers(init?.headers);
    if (token) headers.set("Authorization", `Bearer ${token}`);
    if (init?.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    return fetch(url, { ...init, headers, cache: "no-store" });
  };

  useEffect(() => {
    if (!isLiveSupabase) {
      const timer = setTimeout(() => {
        setUsers(loadInitialUsers());
        setIsLoading(false);
      }, 0);
      return () => clearTimeout(timer);
    }

    let active = true;
    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const token = await getAccessToken();
        const res = await fetch("/api/admin/users", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          cache: "no-store",
        });
        const data = (await res.json()) as {
          users?: AdminUserRecord[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Impossible de charger les administrateurs.");
          return;
        }
        setUsers(data.users ?? []);
      } catch {
        if (active) setError("Erreur réseau lors du chargement des utilisateurs.");
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [isLiveSupabase, getAccessToken]);

  useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => setFeedback(null), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 6000);
    return () => clearTimeout(t);
  }, [error]);

  useEffect(() => {
    if (!modalError) return;
    const t = setTimeout(() => setModalError(null), 5000);
    return () => clearTimeout(t);
  }, [modalError]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (pendingDeleteUser) setPendingDeleteUser(null);
        else if (isLeaveModalOpen) setIsLeaveModalOpen(false);
        else if (isAddModalOpen) {
          setIsAddModalOpen(false);
          setModalError(null);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isAddModalOpen, isLeaveModalOpen, pendingDeleteUser]);

  const persistLocalUsers = (next: AdminUserRecord[]) => {
    setUsers(next);
    if (!isLiveSupabase && typeof window !== "undefined") {
      window.localStorage.setItem(ADMIN_USERS_STORAGE_KEY, JSON.stringify(next));
    }
  };

  const editingUser = editingUserId
    ? users.find((u) => u.id === editingUserId) ?? null
    : null;

  const isDirty = Boolean(
    editingUser &&
      ((editingUser.role !== "super_admin" &&
        !samePermissions(draftPermissions, editingUser.permissions)) ||
        (!editingUser.hasPassword && draftPassword.trim().length > 0))
  );

  const openUserDetail = (user: AdminUserRecord) => {
    setEditingUserId(user.id);
    setDraftPermissions([...user.permissions]);
    setDraftPassword("");
    setShowPassword(false);
  };

  const closeUserDetail = () => {
    setEditingUserId(null);
    setDraftPermissions([]);
    setDraftPassword("");
    setShowPassword(false);
    setIsLeaveModalOpen(false);
  };

  const handleBackClick = () => {
    if (isDirty) {
      setIsLeaveModalOpen(true);
      return;
    }
    closeUserDetail();
  };

  const handleSaveDetail = async (goBackAfter = false) => {
    if (!editingUser || isBusy) return;
    const setInitialPassword =
      !editingUser.hasPassword && draftPassword.trim().length > 0;
    if (setInitialPassword) {
      const check = evaluatePassword(draftPassword.trim());
      if (!check.isValid) {
        setError(check.firstError ?? getErrorByCode("AUTH_PASSWORD_WEAK"));
        return;
      }
    }

    if (isLiveSupabase) {
      setIsBusy(true);
      setError(null);
      try {
        const res = await authFetch(`/api/admin/users/${editingUser.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            permissions: draftPermissions,
            ...(setInitialPassword
              ? { initialPassword: draftPassword.trim() }
              : {}),
          }),
        });
        const data = (await res.json()) as {
          user?: AdminUserRecord;
          error?: string;
        };
        if (!res.ok || !data.user) {
          setError(data.error || "Impossible d'enregistrer les modifications.");
          return;
        }
        setUsers((prev) =>
          prev.map((u) => (u.id === data.user!.id ? data.user! : u))
        );
        setDraftPermissions([...data.user.permissions]);
        setDraftPassword("");
        setShowPassword(false);
        setFeedback(
          setInitialPassword
            ? `Accès et mot de passe initial enregistrés pour ${data.user.name}.`
            : `Accès enregistrés pour ${data.user.name}.`
        );
        if (goBackAfter) closeUserDetail();
      } catch {
        setError("Erreur réseau lors de la sauvegarde.");
      } finally {
        setIsBusy(false);
      }
      return;
    }

    const next = users.map((u) =>
      u.id === editingUser.id
        ? {
            ...u,
            permissions: [...draftPermissions],
            hasPassword: u.hasPassword || setInitialPassword,
          }
        : u
    );
    persistLocalUsers(next);
    setDraftPassword("");
    setShowPassword(false);
    setFeedback(
      setInitialPassword
        ? `Accès et mot de passe initial enregistrés pour ${editingUser.name}.`
        : `Accès enregistrés pour ${editingUser.name}.`
    );
    if (goBackAfter) closeUserDetail();
  };

  const handleToggleDraftPermission = (pageId: AdminPageId) => {
    setDraftPermissions((prev) =>
      prev.includes(pageId)
        ? prev.filter((id) => id !== pageId)
        : [...prev, pageId]
    );
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    const trimmedEmail = newEmail.trim().toLowerCase();
    if (!trimmedName || !trimmedEmail) {
      setModalError("Merci de renseigner le nom et l'e-mail.");
      return;
    }

    if (isLiveSupabase) {
      setIsBusy(true);
      setModalError(null);
      try {
        const res = await authFetch("/api/admin/users", {
          method: "POST",
          body: JSON.stringify({ name: trimmedName, email: trimmedEmail }),
        });
        const data = (await res.json()) as {
          user?: AdminUserRecord;
          error?: string;
        };
        if (!res.ok || !data.user) {
          setModalError(
            data.error || "Impossible de créer/inviter cet utilisateur."
          );
          return;
        }
        setUsers((prev) => [...prev, data.user!]);
        setNewName("");
        setNewEmail("");
        setIsAddModalOpen(false);
        setFeedback(
          `${data.user.name} invité avec 0 accès par défaut. Un e-mail Supabase lui a été envoyé.`
        );
      } catch {
        setModalError("Erreur réseau lors de la création.");
      } finally {
        setIsBusy(false);
      }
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
    persistLocalUsers([...users, created]);
    setNewName("");
    setNewEmail("");
    setModalError(null);
    setIsAddModalOpen(false);
    setFeedback(`${created.name} créé avec 0 accès par défaut (mode local).`);
  };

  const handleToggleActive = async (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target || target.role === "super_admin" || isBusy) return;

    if (isLiveSupabase) {
      setIsBusy(true);
      setError(null);
      try {
        const res = await authFetch(`/api/admin/users/${userId}`, {
          method: "PATCH",
          body: JSON.stringify({ isActive: !target.isActive }),
        });
        const data = (await res.json()) as {
          user?: AdminUserRecord;
          error?: string;
        };
        if (!res.ok || !data.user) {
          setError(data.error || "Impossible de modifier le statut.");
          return;
        }
        setUsers((prev) =>
          prev.map((u) => (u.id === data.user!.id ? data.user! : u))
        );
      } finally {
        setIsBusy(false);
      }
      return;
    }

    persistLocalUsers(
      users.map((u) =>
        u.id === userId ? { ...u, isActive: !u.isActive } : u
      )
    );
  };

  const handleDeleteUser = async (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target || target.role === "super_admin" || isBusy) return;

    if (isLiveSupabase) {
      setIsBusy(true);
      setError(null);
      try {
        const res = await authFetch(`/api/admin/users/${userId}`, {
          method: "DELETE",
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          setError(data.error || "Impossible de supprimer cet utilisateur.");
          return;
        }
        setUsers((prev) => prev.filter((u) => u.id !== userId));
        setPendingDeleteUser(null);
        if (editingUserId === userId) closeUserDetail();
        setFeedback(`Utilisateur « ${target.name} » supprimé définitivement.`);
      } finally {
        setIsBusy(false);
      }
      return;
    }

    persistLocalUsers(users.filter((u) => u.id !== userId));
    setPendingDeleteUser(null);
    if (editingUserId === userId) closeUserDetail();
    setFeedback(`Utilisateur « ${target.name} » supprimé.`);
  };

  const handleSendPasswordReset = async () => {
    if (!editingUser || isBusy) return;
    if (isLiveSupabase) {
      setIsBusy(true);
      setError(null);
      try {
        const res = await authFetch(
          `/api/admin/users/${editingUser.id}/reset-password`,
          { method: "POST" }
        );
        const data = (await res.json()) as { mode?: string; error?: string };
        if (!res.ok) {
          setError(data.error || "Échec de l'envoi de l'e-mail.");
          return;
        }
        setFeedback(
          data.mode === "invite"
            ? `Invitation renvoyée à ${editingUser.email}.`
            : `E-mail de réinitialisation envoyé à ${editingUser.email}.`
        );
      } finally {
        setIsBusy(false);
      }
      return;
    }

    setFeedback(`E-mail simulé pour ${editingUser.email} (mode local).`);
  };

  // Liste des utilisateurs gérables : exclut toujours le super_admin ET soi-même
  const manageableUsers = users.filter(
    (u) => u.role !== "super_admin" && u.id !== currentUser.id
  );

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col border border-cg-shellstone bg-cg-white p-4">
      {feedback && (
        <div className="mb-3 flex shrink-0 items-center justify-between gap-2 border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-3 flex shrink-0 items-center justify-between gap-2 border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* ===== VUE 1 : LISTE DES AUTRES ADMINISTRATEURS ===== */}
      {!editingUser && (
        <div className="flex min-h-0 flex-1 flex-col space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cg-shellstone/70 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-cg-black">
                Autres administrateurs ({manageableUsers.length})
              </h2>
              <p className="text-xs text-cg-muted">
                Tout nouvel utilisateur démarre avec{" "}
                <strong className="text-cg-black">0 accès</strong> et recevra
                un e-mail pour définir son mot de passe.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                setIsAddModalOpen(true);
              }}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-cg-royale px-4 text-[11px] font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Ajouter
            </button>
          </div>

          <div className="min-h-0 flex-1 divide-y divide-cg-shellstone overflow-y-auto border border-cg-shellstone">
            {isLoading ? (
              <div className="space-y-3 p-4">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-14 animate-pulse bg-cg-swan"
                  />
                ))}
              </div>
            ) : manageableUsers.length === 0 ? (
              <div className="flex h-full min-h-[140px] flex-col items-center justify-center p-8 text-center text-xs text-cg-muted">
                Aucun autre administrateur configuré pour le moment.
              </div>
            ) : (
              manageableUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex flex-col justify-between gap-3 bg-cg-white p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-cg-black">
                        {user.name}
                      </p>
                      <span className="bg-cg-swan px-2 py-0.5 text-[9px] font-semibold tracking-[0.1em] text-cg-ink uppercase tabular-nums">
                        {user.permissions.length} page
                        {user.permissions.length > 1 ? "s" : ""} autorisée
                        {user.permissions.length > 1 ? "s" : ""}
                      </span>
                      {!user.hasPassword && (
                        <span className="bg-amber-50 px-2 py-0.5 text-[9px] font-semibold text-amber-800 uppercase">
                          En attente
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
                      onClick={() => openUserDetail(user)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-cg-shellstone bg-cg-white px-3 text-[10px] font-semibold text-cg-royale uppercase transition-colors hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white"
                    >
                      <KeyRound className="h-3 w-3" />
                      Accès
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleActive(user.id)}
                      className="h-8 cursor-pointer border border-cg-shellstone px-2.5 text-[10px] font-semibold text-cg-ink uppercase transition-colors hover:border-cg-black disabled:opacity-50"
                    >
                      {user.isActive ? "Désactiver" : "Activer"}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setPendingDeleteUser(user)}
                      title="Supprimer"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-red-200 text-red-700 transition-colors hover:border-red-700 hover:bg-red-700 hover:text-cg-white disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ===== VUE 2 : ÉDITION COMPACTE (SANS SCROLL DESKTOP) ===== */}
      {editingUser && (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          {/* En-tête fiche */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-cg-shellstone/70 pb-2.5">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleBackClick}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-cg-shellstone bg-cg-white px-2.5 text-[10px] font-semibold text-cg-ink uppercase transition-colors hover:border-cg-black"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Retour
              </button>
              <div className="min-w-0 leading-tight">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-sm font-semibold text-cg-black">
                    {editingUser.name}
                  </h2>
                  {!editingUser.isActive && (
                    <span className="bg-red-50 px-2 py-0.5 text-[9px] font-semibold text-red-700 uppercase">
                      Désactivé
                    </span>
                  )}
                </div>
                <p className="truncate text-[11px] text-cg-muted">
                  {editingUser.email}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleToggleActive(editingUser.id)}
                className="h-8 cursor-pointer border border-cg-shellstone bg-cg-white px-2.5 text-[10px] font-semibold text-cg-ink uppercase transition-colors hover:border-cg-black disabled:opacity-50"
              >
                {editingUser.isActive ? "Désactiver" : "Activer"}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setPendingDeleteUser(editingUser)}
                title="Supprimer cet utilisateur"
                className="inline-flex h-8 cursor-pointer items-center gap-1 border border-red-200 bg-cg-white px-2.5 text-[10px] font-semibold text-red-700 uppercase transition-colors hover:border-red-700 hover:bg-red-700 hover:text-cg-white disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Supprimer
              </button>
              <button
                type="button"
                disabled={!isDirty || isBusy}
                onClick={() => void handleSaveDetail(false)}
                className={`inline-flex h-8 items-center gap-1.5 px-4 text-[10px] font-semibold tracking-[0.12em] uppercase transition-colors ${
                  isDirty && !isBusy
                    ? "cursor-pointer bg-cg-royale text-cg-white hover:bg-cg-sapphire"
                    : "cursor-not-allowed border border-cg-shellstone bg-cg-swan text-cg-muted"
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                {isBusy ? "Enregistrement…" : "Sauvegarder"}
              </button>
            </div>
          </div>

          {/* Barre compacte Mot de passe */}
          <section className="flex shrink-0 flex-col gap-2 border border-cg-shellstone bg-cg-swan/35 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            {editingUser.hasPassword ? (
              <>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-[10px] font-semibold tracking-[0.14em] text-cg-royale uppercase">
                    Mot de passe
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
                    <Check className="h-3.5 w-3.5" />
                    Déjà défini — modification par e-mail uniquement
                  </span>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleSendPasswordReset()}
                  className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 border border-cg-shellstone bg-cg-white px-2.5 text-[10px] font-semibold text-cg-royale uppercase transition-colors hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white disabled:opacity-50"
                >
                  <Mail className="h-3 w-3" />
                  Envoyer lien par e-mail
                </button>
              </>
            ) : (
              <>
                <div className="flex flex-1 flex-wrap items-center gap-2.5">
                  <label
                    htmlFor="user-new-password"
                    className="text-[10px] font-semibold tracking-[0.14em] text-cg-royale uppercase"
                  >
                    Mot de passe initial
                  </label>
                  <div className="flex w-full items-center border border-cg-shellstone bg-cg-white focus-within:border-cg-royale sm:w-64">
                    <input
                      id="user-new-password"
                      type={showPassword ? "text" : "password"}
                      value={draftPassword}
                      onChange={(e) => setDraftPassword(e.target.value)}
                      placeholder="Définir (min. 8 car.)"
                      className="h-8 flex-1 bg-transparent px-2.5 text-xs focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? "Masquer le mot de passe"
                          : "Afficher le mot de passe"
                      }
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center text-cg-muted hover:text-cg-royale"
                    >
                      {showPassword ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleSendPasswordReset()}
                  className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 border border-cg-shellstone bg-cg-white px-2.5 text-[10px] font-semibold text-cg-royale uppercase transition-colors hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white disabled:opacity-50"
                >
                  <Mail className="h-3 w-3" />
                  Renvoyer l&apos;invitation
                </button>
              </>
            )}
          </section>

          {/* Matrice compacte des accès (4 colonnes sur desktop = zéro scroll) */}
          <section className="flex min-h-0 flex-1 flex-col gap-2">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-cg-royale uppercase">
                Accès aux pages ({draftPermissions.length} sélectionnée
                {draftPermissions.length > 1 ? "s" : ""})
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setDraftPermissions(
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
                    setDraftPermissions(getGroupPageIds("Activité"))
                  }
                  className="h-7 cursor-pointer border border-cg-shellstone px-2 text-[10px] font-semibold text-cg-ink uppercase hover:border-cg-royale"
                >
                  Activité seule
                </button>
                <button
                  type="button"
                  onClick={() => setDraftPermissions([])}
                  className="h-7 cursor-pointer border border-red-200 px-2 text-[10px] font-semibold text-red-700 uppercase hover:bg-red-50"
                >
                  Tout retirer
                </button>
              </div>
            </div>

            <div className="grid min-h-0 flex-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {GROUPS.map((group) => {
                const pages = ADMIN_PAGES.filter((p) => p.group === group);
                return (
                  <div
                    key={group}
                    className="flex flex-col border border-cg-shellstone bg-cg-swan/30 p-2.5"
                  >
                    <p className="mb-2 text-[10px] font-semibold tracking-[0.16em] text-cg-royale uppercase">
                      {group}
                    </p>
                    <div className="space-y-1.5">
                      {pages.map((page) => {
                        const checked = draftPermissions.includes(page.id);
                        return (
                          <label
                            key={page.id}
                            className={`flex cursor-pointer items-center justify-between border px-2.5 py-1.5 text-[11px] transition-colors ${
                              checked
                                ? "border-cg-royale bg-cg-royale text-cg-white"
                                : "border-cg-shellstone bg-cg-white text-cg-ink hover:border-cg-royale"
                            }`}
                          >
                            <span className="truncate font-medium">
                              {page.label}
                            </span>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                handleToggleDraftPermission(page.id)
                              }
                              className="ml-2 h-3.5 w-3.5 shrink-0 accent-cg-quicksand"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Modale d'ajout utilisateur */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/60 p-4 backdrop-blur-[1px]"
          onClick={() => {
            setIsAddModalOpen(false);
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
                  setIsAddModalOpen(false);
                  setModalError(null);
                }}
                aria-label="Fermer"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-cg-white/80 hover:text-cg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleCreateUser(e)}
              className="space-y-4 p-5"
            >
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
                <strong className="text-cg-black">aucun accès</strong>. Avec
                Supabase Auth, un e-mail d&apos;invitation lui sera envoyé pour
                définir son mot de passe.
              </p>

              <div className="flex justify-end gap-2 border-t border-cg-shellstone pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setModalError(null);
                  }}
                  className="h-9 cursor-pointer border border-cg-shellstone px-4 text-xs font-semibold text-cg-ink uppercase hover:border-cg-black"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isBusy}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-cg-royale px-5 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase hover:bg-cg-sapphire disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {isBusy ? "Création…" : "Créer (0 accès)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modale de confirmation de suppression utilisateur */}
      {pendingDeleteUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/60 p-4 backdrop-blur-[2px]"
          onClick={() => setPendingDeleteUser(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-user-modal-title"
        >
          <div
            className="w-full max-w-lg overflow-hidden border border-cg-shellstone bg-cg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center bg-red-50 text-red-700 ring-1 ring-red-200">
                  <Trash2 className="h-5 w-5" />
                </span>
                <div>
                  <h3
                    id="delete-user-modal-title"
                    className="text-base font-semibold text-cg-black"
                  >
                    Supprimer cet utilisateur ?
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-cg-muted">
                    Le compte de{" "}
                    <strong className="text-cg-ink">
                      {pendingDeleteUser.name}
                    </strong>{" "}
                    ({pendingDeleteUser.email}) perdra immédiatement tous ses
                    accès. Cette action est irréversible.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingDeleteUser(null)}
                aria-label="Fermer"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-black"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-cg-shellstone bg-cg-swan/50 px-6 py-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPendingDeleteUser(null)}
                className="inline-flex h-10 cursor-pointer items-center justify-center border border-cg-shellstone bg-cg-white px-4 text-xs font-semibold tracking-[0.08em] text-cg-ink uppercase transition-colors hover:border-cg-black"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleDeleteUser(pendingDeleteUser.id)}
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 bg-red-700 px-4 text-xs font-bold tracking-[0.08em] text-cg-white uppercase transition-colors hover:bg-red-800 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" />
                Supprimer définitivement
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modale de confirmation si retour avec modifications non sauvegardées */}
      {isLeaveModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/60 p-4 backdrop-blur-[2px]"
          onClick={() => setIsLeaveModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-modal-title"
        >
          <div
            className="w-full max-w-lg overflow-hidden border border-cg-shellstone bg-cg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center bg-amber-50 text-amber-700 ring-1 ring-amber-200">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div>
                  <h3
                    id="leave-modal-title"
                    className="text-base font-semibold text-cg-black"
                  >
                    Modifications non enregistrées
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-cg-muted">
                    Vous avez des changements en attente pour{" "}
                    <strong className="text-cg-ink">{editingUser?.name}</strong>.
                    Sauvegardez-les avant de quitter pour ne rien perdre.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsLeaveModalOpen(false)}
                aria-label="Fermer"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-black"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-cg-shellstone bg-cg-swan/50 px-6 py-4 sm:grid-cols-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setIsLeaveModalOpen(false);
                  void handleSaveDetail(true);
                }}
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 border border-cg-royale bg-cg-white px-4 text-xs font-semibold tracking-[0.08em] text-cg-royale uppercase transition-colors hover:bg-cg-royale/5 disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5 shrink-0" />
                Sauvegarder et quitter
              </button>
              <button
                type="button"
                onClick={closeUserDetail}
                className="inline-flex h-10 cursor-pointer items-center justify-center bg-cg-royale px-4 text-xs font-bold tracking-[0.08em] text-cg-white uppercase transition-colors hover:bg-red-700"
              >
                Quitter sans sauvegarder
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
