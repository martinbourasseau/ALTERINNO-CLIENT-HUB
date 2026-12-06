import type { AppRole, FileItem, Folder, Role, User, Workspace, Zone } from "./types";

/**
 * Règles d'accès centralisées.
 * Dans le prototype elles filtrent l'interface ; en production elles doivent
 * être appliquées côté serveur à chaque requête (le client n'est jamais une
 * source de confiance).
 */

export const isStaff = (role?: AppRole) => role === "super_admin" || role === "consultant";
export const isClient = (role?: AppRole) => role === "client_admin" || role === "client_member";
/** Côté auteur (client / Alterinno) d'un rôle applicatif. */
export const sideOf = (role?: AppRole): Role => (isStaff(role) ? "consultant" : "client");
export const zoneOf = (role: AppRole): Zone => (role === "super_admin" ? "admin" : role === "consultant" ? "consultant" : "client");
export const ZONE_BASE: Record<Zone, string> = { admin: "/admin", consultant: "/consultant", client: "/espace" };

export const ROLE_LABEL: Record<AppRole, string> = {
  super_admin: "Administratrice Alterinno",
  consultant: "Consultant",
  client_admin: "Administrateur client",
  client_member: "Membre client",
};

export function canAccessWorkspace(user: User | null, workspaceId: string): boolean {
  if (!user || user.status === "désactivé") return false;
  if (user.role === "super_admin") return true;
  if (isClient(user.role)) return user.workspaceId === workspaceId;
  return !!user.workspaceIds?.includes(workspaceId);
}

/** Matrice des permissions par rôle (référence pour les politiques RLS). */
export const CAN = {
  manageCompanies: (r: AppRole) => r === "super_admin",
  manageUsers: (r: AppRole) => r === "super_admin",
  assignConsultants: (r: AppRole) => r === "super_admin",
  viewAudit: (r: AppRole) => r === "super_admin",
  inviteTeam: (r: AppRole) => r === "super_admin" || r === "client_admin",
  uploadDocuments: (_r: AppRole) => true,
  manageVisibility: (r: AppRole) => isStaff(r),
  editJourney: (r: AppRole) => isStaff(r),
  deleteOwnFiles: (r: AppRole) => r !== "client_member",
};

export function visibleFiles(user: User, ws: Workspace): FileItem[] {
  if (!canAccessWorkspace(user, ws.id)) return [];
  return isStaff(user.role) ? ws.files : ws.files.filter((f) => f.sharedWithClient);
}

export function canWriteFolder(user: User, folder: Folder | null): boolean {
  if (isStaff(user.role)) return true;
  if (!folder) return false; // la racine est gérée par Alterinno
  return folder.access === "client";
}

export function canEditFile(user: User, file: FileItem, folder: Folder | undefined): boolean {
  if (isStaff(user.role)) return true;
  if (!CAN.deleteOwnFiles(user.role)) return false;
  return file.ownerRole === "client" && folder?.access === "client";
}

export function canManageFolder(user: User, folder: Folder): boolean {
  if (isStaff(user.role)) return true;
  if (user.role === "client_member") return false;
  return folder.parentId !== null && folder.access === "client";
}

export const PRIVATE_PREFIXES = ["/espace", "/consultant", "/admin"] as const;

export function routeAllowed(role: AppRole | undefined, pathname: string) {
  if (!role) return false;
  if (pathname.startsWith("/admin")) return role === "super_admin";
  if (pathname.startsWith("/consultant")) return role === "consultant";
  if (pathname.startsWith("/espace")) return isClient(role);
  return true;
}
