"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "./store";
import { ZONE_BASE, canAccessWorkspace, isClient, visibleFiles, zoneOf } from "./permissions";
import type { User, Workspace } from "./types";

export function useHydrated() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const p = useStore.persist;
    if (!p) return setOk(true);
    const unsub = p.onFinishHydration(() => setOk(true));
    setOk(p.hasHydrated());
    return unsub;
  }, []);
  return ok;
}

export function useCurrentUser(): User | null {
  const session = useStore((s) => s.session);
  const users = useStore((s) => s.users);
  return useMemo(() => users.find((u) => u.id === session?.userId) ?? null, [users, session]);
}

/** Espace courant, après contrôle d'accès. */
export function useWorkspace(): { ws: Workspace | null; user: User | null } {
  const user = useCurrentUser();
  const active = useStore((s) => s.activeWorkspaceId);
  const workspaces = useStore((s) => s.workspaces);
  let id = isClient(user?.role) ? user!.workspaceId : active;
  // Espace actif non autorisé pour ce profil (ex. après changement de rôle) : premier espace autorisé.
  if (user && !isClient(user.role) && (!id || !canAccessWorkspace(user, id))) id = Object.keys(workspaces).find((k) => canAccessWorkspace(user, k)) ?? null;
  const ws = id && canAccessWorkspace(user, id) ? workspaces[id] ?? null : null;
  return { ws, user };
}

export function useVisibleFiles() {
  const { ws, user } = useWorkspace();
  return useMemo(() => (ws && user ? visibleFiles(user, ws) : []), [ws, user]);
}

export function useBase() {
  const user = useCurrentUser();
  return user ? ZONE_BASE[zoneOf(user.role)] : "/espace";
}

export function useStorage() {
  const { ws } = useWorkspace();
  return useMemo(() => {
    if (!ws) return { used: 0, quota: 1, docs: 0, images: 0, archive: 0 };
    const docs = ws.files.filter((f) => !["png", "jpg"].includes(f.kind)).reduce((s, f) => s + f.size, 0);
    const images = ws.files.filter((f) => ["png", "jpg"].includes(f.kind)).reduce((s, f) => s + f.size, 0);
    return { used: docs + images + ws.archiveBytes, quota: ws.quotaBytes, docs, images, archive: ws.archiveBytes };
  }, [ws]);
}
