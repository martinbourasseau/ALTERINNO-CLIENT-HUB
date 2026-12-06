"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEMO_USERS, seedAudit, seedWorkspaces } from "./seed";
import type { SessionInfo } from "./auth";
import { uid } from "./format";
import type {
  AppRole,
  AuditEntry,
  Role,
  ActionItem,
  ActionStatus,
  Appointment,
  ContactRequest,
  FileItem,
  FileKind,
  Goal,
  User,
  Workspace,
} from "./types";

/**
 * Magasin local de la démonstration (localStorage).
 * Chaque mutation cible explicitement un `workspaceId` : c'est la frontière
 * d'isolation qu'une API devra reproduire (ex. /api/workspaces/:id/files).
 */

type WsPatch = (ws: Workspace) => Partial<Workspace>;

interface State {
  session: SessionInfo | null;
  users: User[];
  workspaces: Record<string, Workspace>;
  /** Espace actuellement administré par le consultant ou l'administratrice. */
  activeWorkspaceId: string | null;
  /** Historique des opérations (journal d'audit, en ajout seul). */
  audit: AuditEntry[];

  setSession: (s: SessionInfo | null) => void;
  setActiveWorkspace: (id: string) => void;
  resetDemo: () => void;
  updateUser: (id: string, patch: Partial<User>) => void;

  patch: (wsId: string, fn: WsPatch) => void;
  log: (wsId: string, actor: string, verb: string, target: string) => void;

  // Fichiers & dossiers
  createFolder: (wsId: string, parentId: string | null, name: string, actor: string) => string;
  renameFolder: (wsId: string, id: string, name: string) => void;
  deleteFolder: (wsId: string, id: string) => void;
  addFiles: (wsId: string, files: Omit<FileItem, "id" | "workspaceId" | "createdAt" | "updatedAt">[], actor: string) => void;
  renameFile: (wsId: string, id: string, name: string) => void;
  moveFile: (wsId: string, id: string, folderId: string) => void;
  deleteFile: (wsId: string, id: string) => void;
  touchFile: (wsId: string, id: string) => void;
  setFileShared: (wsId: string, id: string, shared: boolean) => void;

  // Plan d'action
  upsertAction: (wsId: string, a: Omit<ActionItem, "workspaceId" | "id"> & { id?: string }) => void;
  setActionStatus: (wsId: string, id: string, status: ActionStatus) => void;
  deleteAction: (wsId: string, id: string) => void;

  // Objectifs, parcours
  upsertGoal: (wsId: string, g: Omit<Goal, "workspaceId" | "id"> & { id?: string }) => void;
  updateStep: (wsId: string, key: string, patch: { progress?: number; consultantNote?: string }) => void;

  // Communication
  markNotificationRead: (wsId: string, id: string, read?: boolean) => void;
  markAllNotificationsRead: (wsId: string) => void;
  sendMessage: (wsId: string, convId: string, role: Role, author: string, body: string, attachmentName?: string) => void;
  markConversationRead: (wsId: string, convId: string) => void;
  addContactRequest: (wsId: string, r: Omit<ContactRequest, "id" | "workspaceId" | "createdAt" | "status">) => void;
  setContactStatus: (wsId: string, id: string, status: ContactRequest["status"]) => void;

  // Rendez-vous
  addAppointment: (wsId: string, a: Omit<Appointment, "id" | "workspaceId">) => void;
  setAppointmentStatus: (wsId: string, id: string, status: Appointment["status"]) => void;

  // Compte
  revokeSession: (wsId: string, id: string) => void;
  setPref: (wsId: string, key: string, value: boolean) => void;

  // Administration
  addAudit: (e: Omit<AuditEntry, "id" | "at">) => void;
  setAssignment: (consultantId: string, wsId: string, on: boolean) => void;
  inviteUser: (input: { firstName: string; lastName: string; email: string; role: AppRole; workspaceId?: string; title?: string }) => string;
  setUserRole: (id: string, role: AppRole) => void;
  setUserStatus: (id: string, status: User["status"]) => void;

  // Consultant
  createWorkspace: (input: { company: string; sector: string; contactName: string; contactEmail: string; mission: string }) => string;
}

const now = () => new Date().toISOString();

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      session: null,
      users: DEMO_USERS,
      workspaces: seedWorkspaces(),
      activeWorkspaceId: "ws-ravel",
      audit: seedAudit(),

      setSession: (session) => set({ session }),
      setActiveWorkspace: (id) => set({ activeWorkspaceId: id }),
      resetDemo: () => set({ users: DEMO_USERS, workspaces: seedWorkspaces(), activeWorkspaceId: "ws-ravel", audit: seedAudit() }),

      addAudit: (e) => set((s) => ({ audit: [{ ...e, id: uid("au"), at: now() }, ...s.audit].slice(0, 300) })),
      setAssignment: (consultantId, wsId, on) =>
        set((s) => ({
          users: s.users.map((u) =>
            u.id === consultantId
              ? { ...u, workspaceIds: on ? [...new Set([...(u.workspaceIds ?? []), wsId])] : (u.workspaceIds ?? []).filter((x) => x !== wsId) }
              : u,
          ),
        })),
      inviteUser: ({ firstName, lastName, email, role, workspaceId, title }) => {
        const id = uid("u");
        const ws = workspaceId ? get().workspaces[workspaceId] : undefined;
        set((s) => ({
          users: [
            ...s.users,
            {
              id,
              role,
              status: "invité",
              firstName,
              lastName,
              email,
              title: title ?? "",
              company: ws?.company ?? "Alterinno",
              workspaceId: role === "client_admin" || role === "client_member" ? workspaceId : undefined,
              workspaceIds: role === "consultant" ? [] : undefined,
              avatarColor: role === "consultant" ? "berry" : "teal",
            },
          ],
        }));
        return id;
      },
      setUserRole: (id, role) => set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, role } : u)) })),
      setUserStatus: (id, status) => set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, status } : u)) })),
      updateUser: (id, p) => set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, ...p } : u)) })),

      patch: (wsId, fn) =>
        set((s) => {
          const ws = s.workspaces[wsId];
          if (!ws) return s;
          return { workspaces: { ...s.workspaces, [wsId]: { ...ws, ...fn(ws) } } };
        }),

      log: (wsId, actor, verb, target) =>
        get().patch(wsId, (ws) => ({
          activity: [{ id: uid("ev"), workspaceId: wsId, actor, verb, target, at: now() }, ...ws.activity].slice(0, 60),
        })),

      createFolder: (wsId, parentId, name, actor) => {
        const id = uid("fd");
        get().patch(wsId, (ws) => ({
          folders: [...ws.folders, { id, workspaceId: wsId, parentId, name, access: "client", createdAt: now() }],
        }));
        get().log(wsId, actor, "a créé le dossier", name);
        return id;
      },
      renameFolder: (wsId, id, name) =>
        get().patch(wsId, (ws) => ({ folders: ws.folders.map((f) => (f.id === id ? { ...f, name } : f)) })),
      deleteFolder: (wsId, id) =>
        get().patch(wsId, (ws) => {
          const doomed = new Set([id]);
          let grew = true;
          while (grew) {
            grew = false;
            for (const f of ws.folders)
              if (f.parentId && doomed.has(f.parentId) && !doomed.has(f.id)) {
                doomed.add(f.id);
                grew = true;
              }
          }
          return {
            folders: ws.folders.filter((f) => !doomed.has(f.id)),
            files: ws.files.filter((f) => !doomed.has(f.folderId)),
          };
        }),

      addFiles: (wsId, files, actor) => {
        const stamp = now();
        const created: FileItem[] = files.map((f) => ({ ...f, id: uid("fl"), workspaceId: wsId, createdAt: stamp, updatedAt: stamp }));
        get().patch(wsId, (ws) => ({ files: [...created, ...ws.files] }));
        created.forEach((f) => get().log(wsId, actor, "a déposé", f.name));
      },
      renameFile: (wsId, id, name) =>
        get().patch(wsId, (ws) => ({ files: ws.files.map((f) => (f.id === id ? { ...f, name, updatedAt: now() } : f)) })),
      moveFile: (wsId, id, folderId) =>
        get().patch(wsId, (ws) => ({ files: ws.files.map((f) => (f.id === id ? { ...f, folderId, updatedAt: now() } : f)) })),
      deleteFile: (wsId, id) => get().patch(wsId, (ws) => ({ files: ws.files.filter((f) => f.id !== id) })),
      touchFile: (wsId, id) =>
        get().patch(wsId, (ws) => ({ files: ws.files.map((f) => (f.id === id ? { ...f, lastOpenedAt: now() } : f)) })),
      setFileShared: (wsId, id, shared) =>
        get().patch(wsId, (ws) => ({ files: ws.files.map((f) => (f.id === id ? { ...f, sharedWithClient: shared } : f)) })),

      upsertAction: (wsId, a) =>
        get().patch(wsId, (ws) => {
          if (a.id && ws.actions.some((x) => x.id === a.id))
            return { actions: ws.actions.map((x) => (x.id === a.id ? { ...x, ...a, id: x.id } : x)) };
          return { actions: [{ ...a, id: uid("ac"), workspaceId: wsId }, ...ws.actions] };
        }),
      setActionStatus: (wsId, id, status) =>
        get().patch(wsId, (ws) => ({ actions: ws.actions.map((x) => (x.id === id ? { ...x, status } : x)) })),
      deleteAction: (wsId, id) => get().patch(wsId, (ws) => ({ actions: ws.actions.filter((x) => x.id !== id) })),

      upsertGoal: (wsId, g) =>
        get().patch(wsId, (ws) => {
          if (g.id && ws.goals.some((x) => x.id === g.id))
            return { goals: ws.goals.map((x) => (x.id === g.id ? { ...x, ...g, id: x.id } : x)) };
          return { goals: [...ws.goals, { ...g, id: uid("gl"), workspaceId: wsId }] };
        }),
      updateStep: (wsId, key, p) =>
        get().patch(wsId, (ws) => ({ steps: ws.steps.map((s) => (s.key === key ? { ...s, ...p } : s)) })),

      markNotificationRead: (wsId, id, read = true) =>
        get().patch(wsId, (ws) => ({ notifications: ws.notifications.map((n) => (n.id === id ? { ...n, read } : n)) })),
      markAllNotificationsRead: (wsId) =>
        get().patch(wsId, (ws) => ({ notifications: ws.notifications.map((n) => ({ ...n, read: true })) })),

      sendMessage: (wsId, convId, role, author, body, attachmentName) =>
        get().patch(wsId, (ws) => ({
          conversations: ws.conversations.map((c) =>
            c.id === convId
              ? { ...c, messages: [...c.messages, { id: uid("msg"), authorRole: role, authorName: author, body, sentAt: now(), attachmentName }] }
              : c,
          ),
        })),
      markConversationRead: (wsId, convId) =>
        get().patch(wsId, (ws) => ({ conversations: ws.conversations.map((c) => (c.id === convId ? { ...c, unread: 0 } : c)) })),

      addContactRequest: (wsId, r) =>
        get().patch(wsId, (ws) => ({
          contactRequests: [{ ...r, id: uid("rq"), workspaceId: wsId, createdAt: now(), status: "nouvelle" }, ...ws.contactRequests],
        })),
      setContactStatus: (wsId, id, status) =>
        get().patch(wsId, (ws) => ({ contactRequests: ws.contactRequests.map((r) => (r.id === id ? { ...r, status } : r)) })),

      addAppointment: (wsId, a) =>
        get().patch(wsId, (ws) => ({ appointments: [...ws.appointments, { ...a, id: uid("rdv"), workspaceId: wsId }] })),
      setAppointmentStatus: (wsId, id, status) =>
        get().patch(wsId, (ws) => ({ appointments: ws.appointments.map((a) => (a.id === id ? { ...a, status } : a)) })),

      revokeSession: (wsId, id) => get().patch(wsId, (ws) => ({ sessions: ws.sessions.filter((s) => s.id !== id) })),
      setPref: (wsId, key, value) =>
        get().patch(wsId, (ws) => ({ notificationPrefs: { ...ws.notificationPrefs, [key]: value } })),

      createWorkspace: ({ company, sector, contactName, contactEmail, mission }) => {
        const id = uid("ws");
        const base = seedWorkspaces()["ws-ravel"];
        const names = [
          "01 — Accompagnement stratégique",
          "02 — Documents administratifs",
          "03 — Diagnostic organisationnel",
          "04 — Réunions et comptes rendus",
          "05 — Formation",
          "06 — Plans d'action",
          "07 — Ressources partagées",
        ];
        const stamp = now();
        const folders = names.map((name, i) => ({
          id: `${id}-d${i + 1}`,
          workspaceId: id,
          parentId: null,
          name,
          access: (i === 6 ? "readonly" : "client") as "readonly" | "client",
          createdAt: stamp,
        }));
        const ws: Workspace = {
          id,
          slug: company.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
          company,
          sector,
          contactName,
          mission,
          missionProgress: 0,
          quotaBytes: 10 * 1024 ** 3,
          archiveBytes: 0,
          createdAt: stamp,
          folders,
          files: [],
          actions: [],
          steps: base.steps.map((s, i) => ({ ...s, progress: 0, status: i === 0 ? "current" : "upcoming", consultantNote: "Étape à préparer.", fileIds: [], deadlines: [] })),
          goals: [],
          appointments: [],
          conversations: [{ id: uid("cv"), workspaceId: id, subject: "Bienvenue dans votre espace", consultant: "Claire Morel", unread: 1, messages: [{ id: uid("msg"), authorRole: "consultant", authorName: "Claire Morel", body: `Bonjour ${contactName.split(" ")[0]}, votre espace Alterinno est prêt. Vous y retrouverez tous les documents de notre accompagnement.`, sentAt: stamp }] }],
          notifications: [],
          contactRequests: [],
          activity: [{ id: uid("ev"), workspaceId: id, actor: "Claire Morel", verb: "a créé l'espace", target: company, at: stamp }],
          sessions: [],
          notificationPrefs: { documents: true, messages: true, rendezVous: true, actions: true, resume: false },
        };
        set((s) => ({
          workspaces: { ...s.workspaces, [id]: ws },
          users: [
            ...s.users,
            { id: uid("u"), role: "client_admin", status: "invité", firstName: contactName.split(" ")[0], lastName: contactName.split(" ").slice(1).join(" "), email: contactEmail, title: "Dirigeant", company, workspaceId: id, avatarColor: "ink" },
          ],
          activeWorkspaceId: id,
        }));
        return id;
      },
    }),
    {
      name: "alterinno-client-hub:v2",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        session: s.session,
        users: s.users,
        activeWorkspaceId: s.activeWorkspaceId,
        audit: s.audit,
        // Les URL objet des fichiers déposés n'ont de sens que pendant la session.
        workspaces: Object.fromEntries(
          Object.entries(s.workspaces).map(([k, w]) => [k, { ...w, files: w.files.map(({ localPreviewUrl, ...f }) => f) }]),
        ),
      }),
    },
  ),
);

export type { FileKind };
