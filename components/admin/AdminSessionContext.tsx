"use client";

import { createContext, useContext } from "react";
import {
  DEFAULT_ADMIN_USERS,
  hasAdminPageAccess,
  type AdminPageId,
  type AdminUserRecord,
} from "@/lib/permissions";

interface AdminSessionContextValue {
  readonly user: AdminUserRecord;
  readonly isLiveSupabase: boolean;
  readonly getAccessToken: () => Promise<string | null>;
  readonly canAccess: (pageId: AdminPageId) => boolean;
}

const DEFAULT_VALUE: AdminSessionContextValue = {
  user: DEFAULT_ADMIN_USERS[0],
  isLiveSupabase: false,
  getAccessToken: async () => null,
  canAccess: () => true,
};

export const AdminSessionContext =
  createContext<AdminSessionContextValue>(DEFAULT_VALUE);

export function useAdminSession(): AdminSessionContextValue {
  return useContext(AdminSessionContext);
}

export function buildCanAccess(user: AdminUserRecord) {
  return (pageId: AdminPageId) => hasAdminPageAccess(user, pageId);
}
