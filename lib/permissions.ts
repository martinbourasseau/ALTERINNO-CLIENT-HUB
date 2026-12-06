import type { FileItem, Folder, User, Workspace } from "./types";

/**
 * Règles d'accès centralisées.
 * Dans le prototype elles filtrent l'interface ; en production elles doivent
 * être appliquées côté serveur à chaque requête (le client n'est jamais une
 * source de confiance).
 */

export function canAccessWorkspace(user: User | null, workspaceId: string): boolean {
  if (!user) return false;
  if (user.role === "client") return user.workspaceId === workspaceId;
  return !!user.workspaceIds?.includes(workspaceId);
}

export function visibleFiles(user: User, ws: Workspace): FileItem[] {
  if (!canAccessWorkspace(user, ws.id)) return [];
  return user.role === "consultant" ? ws.files : ws.files.filter((f) => f.sharedWithClient);
}

export function canWriteFolder(user: User, folder: Folder | null): boolean {
  if (user.role === "consultant") return true;
  if (!folder) return false; // la racine est gérée par Alterinno
  return folder.access === "client";
}

export function canEditFile(user: User, file: FileItem, folder: Folder | undefined): boolean {
  if (user.role === "consultant") return true;
  return file.ownerRole === "client" && folder?.access === "client";
}

export function canManageFolder(user: User, folder: Folder): boolean {
  if (user.role === "consultant") return true;
  return folder.parentId !== null && folder.access === "client";
}

export const PRIVATE_PREFIXES = ["/espace", "/consultant"] as const;

export function routeAllowed(role: User["role"] | undefined, pathname: string) {
  if (pathname.startsWith("/consultant")) return role === "consultant";
  if (pathname.startsWith("/espace")) return role === "client";
  return true;
}
