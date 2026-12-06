/**
 * Modèle de données d'ALTERINNO CLIENT HUB.
 * Ces types décrivent le contrat qu'un futur backend devra respecter :
 * chaque entité est rattachée à un `workspaceId` (un espace client isolé).
 */

export type Role = "client" | "consultant";

export type FileKind = "pdf" | "docx" | "xlsx" | "pptx" | "png" | "jpg";

export type ID = string;

export interface User {
  id: ID;
  role: Role;
  firstName: string;
  lastName: string;
  email: string;
  title: string;
  company?: string;
  /** Pour un client : l'espace auquel il est rattaché. */
  workspaceId?: ID;
  /** Pour un consultant : les espaces qu'il est autorisé à administrer. */
  workspaceIds?: ID[];
  avatarColor: "teal" | "sun" | "berry" | "ink";
}

export interface Folder {
  id: ID;
  workspaceId: ID;
  parentId: ID | null;
  name: string;
  /** "client" = le client peut écrire ; "readonly" = lecture seule pour le client. */
  access: "client" | "readonly";
  createdAt: string;
  color?: "teal" | "sun" | "berry";
}

export interface FileItem {
  id: ID;
  workspaceId: ID;
  folderId: ID;
  name: string;
  kind: FileKind;
  size: number;
  createdAt: string;
  updatedAt: string;
  ownerRole: Role;
  ownerName: string;
  sharedWithClient: boolean;
  /** Fichier déposé localement pendant la démo (URL objet en mémoire uniquement). */
  localPreviewUrl?: string;
  summary?: string;
  lastOpenedAt?: string;
}

export type ActionStatus = "todo" | "doing" | "review" | "done";
export type Priority = "haute" | "moyenne" | "basse";

export interface ActionItem {
  id: ID;
  workspaceId: ID;
  title: string;
  description: string;
  owner: string;
  dueDate: string;
  priority: Priority;
  status: ActionStatus;
  stepKey?: StepKey;
}

export type StepKey = "eclairer" | "aligner" | "structurer" | "transformer" | "ancrer";

export interface JourneyStep {
  key: StepKey;
  label: string;
  description: string;
  objectives: string[];
  progress: number;
  status: "done" | "current" | "upcoming";
  consultantNote: string;
  deadlines: { label: string; date: string }[];
  fileIds: ID[];
}

export interface Goal {
  id: ID;
  workspaceId: ID;
  title: string;
  indicator: string;
  target: string;
  current: number; // 0..100
  stepKey: StepKey;
}

export interface Appointment {
  id: ID;
  workspaceId: ID;
  date: string; // ISO
  durationMin: number;
  type: "Visioconférence" | "Sur site" | "Téléphone";
  consultant: string;
  objective: string;
  status: "confirmé" | "demandé" | "passé" | "annulé";
  notes?: string;
}

export interface Message {
  id: ID;
  authorRole: Role;
  authorName: string;
  body: string;
  sentAt: string;
  attachmentName?: string;
}

export interface Conversation {
  id: ID;
  workspaceId: ID;
  subject: string;
  consultant: string;
  unread: number;
  messages: Message[];
}

export interface Notification {
  id: ID;
  workspaceId: ID;
  kind: "document" | "compte-rendu" | "rendez-vous" | "action" | "message";
  title: string;
  detail: string;
  createdAt: string;
  read: boolean;
  href?: string;
}

export interface ContactRequest {
  id: ID;
  workspaceId: ID;
  subject: string;
  category: string;
  message: string;
  attachmentName?: string;
  createdAt: string;
  status: "nouvelle" | "traitée";
}

export interface ActivityEvent {
  id: ID;
  workspaceId: ID;
  actor: string;
  verb: string;
  target: string;
  at: string;
}

export interface DeviceSession {
  id: ID;
  device: string;
  location: string;
  lastActive: string;
  current: boolean;
}

export interface Workspace {
  id: ID;
  slug: string;
  company: string;
  sector: string;
  contactName: string;
  mission: string;
  missionProgress: number;
  quotaBytes: number;
  /** Volume hors documents listés : versions, archives, sauvegardes. */
  archiveBytes: number;
  createdAt: string;
  folders: Folder[];
  files: FileItem[];
  actions: ActionItem[];
  steps: JourneyStep[];
  goals: Goal[];
  appointments: Appointment[];
  conversations: Conversation[];
  notifications: Notification[];
  contactRequests: ContactRequest[];
  activity: ActivityEvent[];
  sessions: DeviceSession[];
  notificationPrefs: Record<string, boolean>;
}
