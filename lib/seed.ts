import type {
  AuditEntry,
  ActionItem,
  Appointment,
  Conversation,
  FileItem,
  FileKind,
  Folder,
  JourneyStep,
  User,
  Workspace,
} from "./types";

/* Données de démonstration — entièrement fictives. */

const DAY = 86_400_000;
const now = () => Date.now();
const iso = (offsetDays: number, hour = 10, min = 0) => {
  const d = new Date(now() + offsetDays * DAY);
  d.setHours(hour, min, 0, 0);
  return d.toISOString();
};

export const CONSULTANT_NAME = "Claire Morel";

export const DEMO_USERS: User[] = [
  {
    id: "u-lucie",
    role: "super_admin",
    firstName: "Lucie",
    lastName: "",
    email: "lucie@alterinno.fr",
    title: "Direction — Alterinno",
    company: "Alterinno",
    avatarColor: "ink",
    status: "actif",
  },
  {
    id: "u-claire",
    role: "consultant",
    firstName: "Claire",
    lastName: "Morel",
    email: "claire.morel@alterinno.fr",
    title: "Consultante senior",
    company: "Alterinno",
    workspaceIds: ["ws-ravel", "ws-ondine"],
    avatarColor: "berry",
    status: "actif",
  },
  {
    id: "u-thomas",
    role: "consultant",
    firstName: "Thomas",
    lastName: "Petit",
    email: "thomas.petit@alterinno.fr",
    title: "Consultant formateur",
    company: "Alterinno",
    workspaceIds: ["ws-ravel", "ws-lisiere"],
    avatarColor: "sun",
    status: "actif",
  },
  {
    id: "u-sophie",
    role: "client_admin",
    firstName: "Sophie",
    lastName: "Lemaire",
    email: "sophie.lemaire@atelier-ravel.fr",
    title: "Directrice générale",
    company: "Atelier Ravel",
    workspaceId: "ws-ravel",
    avatarColor: "teal",
    status: "actif",
  },
  {
    id: "u-marc",
    role: "client_member",
    firstName: "Marc",
    lastName: "Delorme",
    email: "marc.delorme@atelier-ravel.fr",
    title: "Chef d'atelier",
    company: "Atelier Ravel",
    workspaceId: "ws-ravel",
    avatarColor: "teal",
    status: "actif",
  },
  {
    id: "u-nadia",
    role: "client_member",
    firstName: "Nadia",
    lastName: "Benali",
    email: "nadia.benali@atelier-ravel.fr",
    title: "Responsable RH",
    company: "Atelier Ravel",
    workspaceId: "ws-ravel",
    avatarColor: "teal",
    status: "invité",
  },
  {
    id: "u-julien",
    role: "client_admin",
    firstName: "Julien",
    lastName: "Garnier",
    email: "j.garnier@cooperative-ondine.fr",
    title: "Président",
    company: "Coopérative Ondine",
    workspaceId: "ws-ondine",
    avatarColor: "sun",
    status: "actif",
  },
  {
    id: "u-camille",
    role: "client_admin",
    firstName: "Camille",
    lastName: "Roy",
    email: "camille.roy@maison-lisiere.fr",
    title: "Gérante",
    company: "Maison Lisière",
    workspaceId: "ws-lisiere",
    avatarColor: "berry",
    status: "actif",
  },
];

const extOf = (name: string) => name.split(".").pop()!.toLowerCase() as FileKind;

const sizeFor = (kind: FileKind, seed: number) => {
  const base: Record<FileKind, number> = {
    pdf: 1_400_000,
    docx: 380_000,
    xlsx: 260_000,
    pptx: 6_800_000,
    png: 2_100_000,
    jpg: 3_600_000,
  };
  return Math.round(base[kind] * (0.45 + ((seed * 37) % 100) / 80));
};

type FileSeed = [name: string, opts?: { client?: boolean; hidden?: boolean; summary?: string }];

function makeFiles(
  workspaceId: string,
  entries: Record<string, FileSeed[]>,
  ownerConsultant = CONSULTANT_NAME,
  clientName = "Client",
): FileItem[] {
  const out: FileItem[] = [];
  let i = 0;
  for (const [folderId, list] of Object.entries(entries)) {
    for (const [name, opts] of list) {
      i++;
      const kind = extOf(name);
      const created = -(i * 2.3 + 3);
      out.push({
        id: `${workspaceId}-f${i}`,
        workspaceId,
        folderId,
        name,
        kind,
        size: sizeFor(kind, i),
        createdAt: iso(created, 9 + (i % 8), (i * 7) % 60),
        updatedAt: iso(created + (i % 3), 11 + (i % 6), (i * 11) % 60),
        ownerRole: opts?.client ? "client" : "consultant",
        ownerName: opts?.client ? clientName : ownerConsultant,
        sharedWithClient: !opts?.hidden,
        summary: opts?.summary,
        lastOpenedAt: i % 5 === 0 ? iso(-(i % 4), 15, i % 60) : undefined,
      });
    }
  }
  return out;
}

function folder(
  workspaceId: string,
  id: string,
  name: string,
  parentId: string | null,
  daysAgo: number,
  access: Folder["access"] = "client",
  color?: Folder["color"],
): Folder {
  return { id, workspaceId, parentId, name, access, createdAt: iso(-daysAgo), color };
}

/* ------------------------------------------------------------------ */
/*  Espace 1 — Atelier Ravel (Sophie Lemaire)                          */
/* ------------------------------------------------------------------ */

function ravel(): Workspace {
  const W = "ws-ravel";
  const folders: Folder[] = [
    folder(W, "r-01", "01 — Accompagnement stratégique", null, 120, "client", "teal"),
    folder(W, "r-01a", "Synthèses", "r-01", 90),
    folder(W, "r-01b", "Livrables", "r-01", 60),
    folder(W, "r-02", "02 — Documents administratifs", null, 120),
    folder(W, "r-02a", "Contrats et conventions", "r-02", 118),
    folder(W, "r-03", "03 — Diagnostic organisationnel", null, 110, "client", "sun"),
    folder(W, "r-03a", "Entretiens", "r-03", 105),
    folder(W, "r-04", "04 — Réunions et comptes rendus", null, 100),
    folder(W, "r-05", "05 — Formation", null, 70, "client", "berry"),
    folder(W, "r-05a", "Supports de formation", "r-05", 68),
    folder(W, "r-06", "06 — Plans d'action", null, 45),
    folder(W, "r-07", "07 — Ressources partagées", null, 120, "readonly"),
  ];

  const files = makeFiles(
    W,
    {
      "r-01": [
        ["Feuille de route stratégique 2027.pdf", { summary: "Trajectoire en trois horizons, priorités et jalons de la direction pour 2027." }],
        ["Cartographie des parties prenantes.pptx"],
        ["Matrice SWOT — atelier du 14 octobre.docx"],
        ["Note de cadrage de la mission.pdf", { summary: "Périmètre, objectifs, livrables et calendrier de l'accompagnement." }],
      ],
      "r-01a": [
        ["Synthèse du séminaire de direction.pdf"],
        ["Synthèse des entretiens managers.docx"],
        ["Tableau des enjeux prioritaires.xlsx"],
      ],
      "r-01b": [
        ["Vision cible 2030.pptx"],
        ["Charte de valeurs — version validée.pdf"],
        ["Schéma de gouvernance.png"],
        ["Brouillon — rapport intermédiaire.docx", { hidden: true }],
        ["Notes de préparation COPIL 4.docx", { hidden: true }],
      ],
      "r-02": [
        ["Proposition d'accompagnement.pdf"],
        ["Bon de commande signé.pdf", { client: true }],
        ["Calendrier prévisionnel.xlsx"],
        ["Attestation OPCO.pdf", { client: true }],
      ],
      "r-02a": [
        ["Convention de prestation.pdf"],
        ["Avenant n°1.pdf"],
        ["Conditions générales.pdf"],
      ],
      "r-03": [
        ["Rapport de diagnostic organisationnel.pdf", { summary: "Constats, irritants, forces et recommandations issus de 14 entretiens et d'un questionnaire." }],
        ["Organigramme actuel.png", { client: true }],
        ["Questionnaire collaborateurs — résultats.xlsx"],
        ["Analyse des processus.docx"],
        ["Atelier de production — vue 01.jpg", { client: true }],
        ["Atelier de production — vue 02.jpg", { client: true }],
      ],
      "r-03a": [
        ["Grille d'entretien.docx"],
        ["Entretien direction — notes.docx"],
        ["Entretien équipe atelier — notes.docx"],
        ["Verbatims anonymisés.pdf"],
      ],
      "r-04": [
        ["CR comité de pilotage n°1.pdf"],
        ["CR comité de pilotage n°2.pdf"],
        ["CR comité de pilotage n°3.docx", { summary: "Décisions sur l'organisation de l'atelier et lancement du parcours managers." }],
        ["Support COPIL décembre.pptx"],
        ["Relevé de décisions.xlsx"],
        ["Paperboard — atelier vision.jpg"],
      ],
      "r-05": [
        ["Programme formation managers.pdf"],
        ["Feuille d'émargement — session 1.pdf", { client: true }],
        ["Évaluation à chaud — session 1.xlsx"],
      ],
      "r-05a": [
        ["Module 1 — Posture managériale.pptx"],
        ["Module 2 — Conduire le changement.pptx"],
        ["Fiche outil — entretien de recadrage.pdf"],
        ["Fiche outil — le feedback.pdf"],
      ],
      "r-06": [
        ["Plan d'action global.xlsx"],
        ["Plan de communication interne.docx"],
        ["Indicateurs de suivi.xlsx"],
        ["Planning de déploiement.pptx"],
      ],
      "r-07": [
        ["Guide de l'espace client.pdf"],
        ["Méthode Alterinno — les cinq étapes.pdf"],
        ["Modèle de compte rendu.docx"],
        ["Kit de facilitation.pdf"],
      ],
    },
    CONSULTANT_NAME,
    "Sophie Lemaire",
  );

  const fid = (name: string) => files.find((f) => f.name.startsWith(name))?.id ?? "";

  const steps: JourneyStep[] = [
    {
      key: "eclairer",
      label: "Éclairer",
      description:
        "Comprendre la situation de l'entreprise : écouter les équipes, observer le fonctionnement réel et poser un diagnostic partagé.",
      objectives: ["Mener les entretiens individuels", "Diffuser le questionnaire collaborateurs", "Restituer le diagnostic à la direction"],
      progress: 100,
      status: "done",
      consultantNote:
        "Diagnostic restitué et validé en comité. Les équipes ont été très ouvertes ; les irritants sur la planification de l'atelier sont clairement identifiés.",
      deadlines: [{ label: "Restitution du diagnostic", date: iso(-62) }],
      fileIds: [fid("Rapport de diagnostic"), fid("Questionnaire"), fid("Verbatims")],
    },
    {
      key: "aligner",
      label: "Aligner",
      description: "Construire une vision commune avec l'équipe de direction et clarifier les priorités.",
      objectives: ["Formaliser la vision cible 2030", "Valider la charte de valeurs", "Prioriser les chantiers"],
      progress: 100,
      status: "done",
      consultantNote: "Vision et valeurs validées le 14 octobre. Trois chantiers prioritaires retenus par la direction.",
      deadlines: [{ label: "Séminaire de direction", date: iso(-38) }],
      fileIds: [fid("Vision cible"), fid("Charte de valeurs"), fid("Synthèse du séminaire")],
    },
    {
      key: "structurer",
      label: "Structurer",
      description: "Traduire la vision en organisation, en rôles et en rituels de pilotage concrets.",
      objectives: ["Redéfinir les rôles de l'encadrement", "Mettre en place les rituels d'équipe", "Construire le tableau de bord"],
      progress: 60,
      status: "current",
      consultantNote:
        "Les fiches de rôle sont en relecture. Prochaine étape : tester les rituels hebdomadaires avec l'équipe atelier avant le COPIL de janvier.",
      deadlines: [
        { label: "Validation des fiches de rôle", date: iso(9) },
        { label: "Premier rituel d'équipe testé", date: iso(16) },
      ],
      fileIds: [fid("Schéma de gouvernance"), fid("Plan d'action global"), fid("Indicateurs")],
    },
    {
      key: "transformer",
      label: "Transformer",
      description: "Accompagner le déploiement sur le terrain, former les managers et ajuster en continu.",
      objectives: ["Former les managers de proximité", "Déployer le plan de communication", "Suivre les indicateurs mensuels"],
      progress: 0,
      status: "upcoming",
      consultantNote: "Le parcours managers démarre en janvier ; la session 1 a servi de pilote.",
      deadlines: [{ label: "Lancement du déploiement", date: iso(40) }],
      fileIds: [fid("Programme formation"), fid("Plan de communication")],
    },
    {
      key: "ancrer",
      label: "Ancrer",
      description: "Rendre l'entreprise autonome : pérenniser les pratiques et mesurer les résultats.",
      objectives: ["Bilan de l'accompagnement", "Transmettre les outils", "Mesurer l'impact à six mois"],
      progress: 0,
      status: "upcoming",
      consultantNote: "À préparer au printemps.",
      deadlines: [{ label: "Bilan final", date: iso(150) }],
      fileIds: [fid("Kit de facilitation")],
    },
  ];

  const actions: ActionItem[] = [
    ["Relire les fiches de rôle des chefs d'équipe", "Annoter les quatre fiches proposées et signaler les écarts avec la réalité terrain.", "Sophie Lemaire", 4, "haute", "doing", "structurer"],
    ["Choisir le créneau du rituel hebdomadaire", "Proposer deux créneaux de 30 minutes compatibles avec les horaires de l'atelier.", "Marc Delorme", 6, "moyenne", "todo", "structurer"],
    ["Compléter le tableau des indicateurs", "Renseigner les valeurs de novembre pour les six indicateurs suivis.", "Sophie Lemaire", 10, "haute", "todo", "structurer"],
    ["Préparer le support du COPIL de janvier", "Structure, points de décision et état d'avancement des chantiers.", CONSULTANT_NAME, 21, "moyenne", "todo", "structurer"],
    ["Valider le plan de communication interne", "Relecture direction avant diffusion aux équipes.", "Sophie Lemaire", 12, "moyenne", "review", "transformer"],
    ["Planifier les sessions 2 et 3 du parcours managers", "Bloquer les dates avec les six managers concernés.", "Nadia Benali", 15, "basse", "todo", "transformer"],
    ["Partager l'organigramme cible avec les équipes", "Présentation en réunion plénière puis affichage.", "Sophie Lemaire", 25, "basse", "todo", "transformer"],
    ["Transmettre la liste des participants à la formation", "Noms, fonctions et contraintes d'agenda.", "Nadia Benali", -3, "moyenne", "done", "transformer"],
    ["Restituer le diagnostic aux équipes", "Réunion d'information collective.", CONSULTANT_NAME, -40, "haute", "done", "eclairer"],
    ["Valider la charte de valeurs", "Version finale relue par le comité de direction.", "Sophie Lemaire", -30, "haute", "done", "aligner"],
    ["Mettre à jour le planning de déploiement", "Intégrer les congés de février.", CONSULTANT_NAME, 8, "moyenne", "review", "structurer"],
    ["Formaliser la procédure d'accueil des nouveaux arrivants", "Première version courte, à tester sur les deux prochaines embauches.", "Marc Delorme", 30, "basse", "todo", "transformer"],
  ].map(([title, description, owner, due, priority, status, stepKey], i) => ({
    id: `${W}-a${i + 1}`,
    workspaceId: W,
    title: title as string,
    description: description as string,
    owner: owner as string,
    dueDate: iso(due as number),
    priority: priority as ActionItem["priority"],
    status: status as ActionItem["status"],
    stepKey: stepKey as ActionItem["stepKey"],
  }));

  const appointments: Appointment[] = [
    { id: "ra1", workspaceId: W, date: iso(3, 14, 0), durationMin: 90, type: "Sur site", consultant: CONSULTANT_NAME, objective: "Atelier fiches de rôle avec les chefs d'équipe", status: "confirmé" },
    { id: "ra2", workspaceId: W, date: iso(-11, 9, 30), durationMin: 120, type: "Sur site", consultant: CONSULTANT_NAME, objective: "Comité de pilotage n°3", status: "passé", notes: "Compte rendu disponible dans 04 — Réunions et comptes rendus." },
    { id: "ra3", workspaceId: W, date: iso(-24, 11, 0), durationMin: 60, type: "Visioconférence", consultant: CONSULTANT_NAME, objective: "Point d'étape mensuel", status: "passé" },
    { id: "ra4", workspaceId: W, date: iso(-38, 9, 0), durationMin: 420, type: "Sur site", consultant: CONSULTANT_NAME, objective: "Séminaire de direction — vision et valeurs", status: "passé" },
    { id: "ra5", workspaceId: W, date: iso(-62, 14, 0), durationMin: 90, type: "Sur site", consultant: CONSULTANT_NAME, objective: "Restitution du diagnostic", status: "passé" },
  ];

  const conversations: Conversation[] = [
    {
      id: "rc1",
      workspaceId: W,
      subject: "Fiches de rôle — relecture",
      consultant: CONSULTANT_NAME,
      unread: 2,
      messages: [
        { id: "m1", authorRole: "client", authorName: "Sophie Lemaire", body: "Bonjour Claire, j'ai commencé la relecture des fiches. Celle du chef d'atelier me semble encore un peu large.", sentAt: iso(-2, 9, 12) },
        { id: "m2", authorRole: "consultant", authorName: CONSULTANT_NAME, body: "Bonjour Sophie, merci pour ce retour. Je vous propose de la scinder en deux : coordination quotidienne et amélioration continue.", sentAt: iso(-1, 16, 40) },
        { id: "m3", authorRole: "consultant", authorName: CONSULTANT_NAME, body: "J'ai déposé une version révisée dans 01 — Accompagnement stratégique / Livrables. On pourra en parler jeudi sur site.", sentAt: iso(0, 8, 55), attachmentName: "Schéma de gouvernance.png" },
      ],
    },
    {
      id: "rc2",
      workspaceId: W,
      subject: "Parcours managers — session 2",
      consultant: "Thomas Petit",
      unread: 1,
      messages: [
        { id: "m4", authorRole: "consultant", authorName: "Thomas Petit", body: "Bonjour Sophie, les évaluations de la session 1 sont très positives. Pouvons-nous caler la session 2 sur la semaine du 12 janvier ?", sentAt: iso(-1, 11, 20) },
      ],
    },
    {
      id: "rc3",
      workspaceId: W,
      subject: "Documents administratifs",
      consultant: CONSULTANT_NAME,
      unread: 0,
      messages: [
        { id: "m5", authorRole: "client", authorName: "Sophie Lemaire", body: "L'attestation OPCO est déposée dans les documents administratifs.", sentAt: iso(-9, 10, 3) },
        { id: "m6", authorRole: "consultant", authorName: CONSULTANT_NAME, body: "Bien reçue, merci. Le dossier administratif est complet.", sentAt: iso(-9, 14, 30) },
      ],
    },
  ];

  return {
    id: W,
    slug: "atelier-ravel",
    company: "Atelier Ravel",
    sector: "Menuiserie et agencement — 48 salariés",
    contactName: "Sophie Lemaire",
    mission: "Structuration de l'organisation et accompagnement de l'encadrement",
    missionProgress: 52,
    quotaBytes: 10 * 1024 ** 3,
    archiveBytes: 0, // calculé ci-dessous
    createdAt: iso(-120),
    folders,
    files,
    actions,
    steps,
    goals: [
      { id: "rg1", workspaceId: W, title: "Clarifier les rôles de l'encadrement", indicator: "Fiches de rôle validées", target: "4 / 4", current: 50, stepKey: "structurer" },
      { id: "rg2", workspaceId: W, title: "Installer des rituels d'équipe réguliers", indicator: "Rituels tenus par mois", target: "4 par équipe", current: 25, stepKey: "structurer" },
      { id: "rg3", workspaceId: W, title: "Renforcer la posture managériale", indicator: "Managers formés", target: "6 / 6", current: 33, stepKey: "transformer" },
      { id: "rg4", workspaceId: W, title: "Partager une vision commune", indicator: "Vision et valeurs diffusées", target: "100 % des équipes", current: 100, stepKey: "aligner" },
      { id: "rg5", workspaceId: W, title: "Réduire les retards de planification atelier", indicator: "Commandes livrées à date", target: "92 %", current: 64, stepKey: "transformer" },
    ],
    appointments,
    conversations,
    notifications: [
      { id: "rn1", workspaceId: W, kind: "document", title: "Un nouveau document a été ajouté", detail: "Schéma de gouvernance.png — Livrables", createdAt: iso(0, 8, 54), read: false, href: "/espace/dossiers?d=r-01b" },
      { id: "rn2", workspaceId: W, kind: "message", title: "Vous avez reçu un nouveau message", detail: "Claire Morel — Fiches de rôle", createdAt: iso(0, 8, 55), read: false, href: "/espace/messagerie" },
      { id: "rn3", workspaceId: W, kind: "rendez-vous", title: "Votre prochain rendez-vous approche", detail: "Atelier fiches de rôle — dans 3 jours", createdAt: iso(-1, 8, 0), read: false, href: "/espace/rendez-vous" },
      { id: "rn4", workspaceId: W, kind: "action", title: "Une nouvelle action vous a été attribuée", detail: "Compléter le tableau des indicateurs", createdAt: iso(-2, 17, 10), read: true, href: "/espace/plan-action" },
      { id: "rn5", workspaceId: W, kind: "compte-rendu", title: "Votre consultant a partagé un compte rendu", detail: "CR comité de pilotage n°3", createdAt: iso(-10, 18, 2), read: true, href: "/espace/dossiers?d=r-04" },
    ],
    contactRequests: [
      { id: "rq1", workspaceId: W, subject: "Facturation du module formation", category: "Question administrative", message: "Pouvez-vous m'indiquer si la session 1 est déjà facturée ?", createdAt: iso(-6, 15), status: "traitée" },
    ],
    activity: [
      { id: "re1", workspaceId: W, actor: CONSULTANT_NAME, verb: "a déposé", target: "Schéma de gouvernance.png", at: iso(0, 8, 54) },
      { id: "re2", workspaceId: W, actor: "Sophie Lemaire", verb: "a consulté", target: "Feuille de route stratégique 2027.pdf", at: iso(-1, 18, 2) },
      { id: "re3", workspaceId: W, actor: CONSULTANT_NAME, verb: "a mis à jour", target: "Plan d'action global.xlsx", at: iso(-2, 11, 15) },
      { id: "re4", workspaceId: W, actor: "Nadia Benali", verb: "a terminé l'action", target: "Liste des participants à la formation", at: iso(-3, 9, 40) },
      { id: "re5", workspaceId: W, actor: "Thomas Petit", verb: "a partagé", target: "Évaluation à chaud — session 1.xlsx", at: iso(-4, 16, 20) },
      { id: "re6", workspaceId: W, actor: "Sophie Lemaire", verb: "a déposé", target: "Feuille d'émargement — session 1.pdf", at: iso(-5, 10, 5) },
    ],
    sessions: [
      { id: "s1", device: "MacBook Pro · Chrome", location: "Nantes, France", lastActive: iso(0), current: true },
      { id: "s2", device: "iPhone · Safari", location: "Nantes, France", lastActive: iso(-1, 19, 12), current: false },
      { id: "s3", device: "Windows · Edge", location: "Saint-Herblain, France", lastActive: iso(-8, 9, 3), current: false },
    ],
    notificationPrefs: { documents: true, messages: true, rendezVous: true, actions: true, resume: false },
  };
}

/* ------------------------------------------------------------------ */
/*  Espace 2 — Coopérative Ondine (Julien Garnier)                     */
/* ------------------------------------------------------------------ */

function ondine(): Workspace {
  const W = "ws-ondine";
  const folders: Folder[] = [
    folder(W, "o-01", "01 — Accompagnement stratégique", null, 40, "client", "teal"),
    folder(W, "o-02", "02 — Documents administratifs", null, 40),
    folder(W, "o-03", "03 — Diagnostic organisationnel", null, 35, "client", "sun"),
    folder(W, "o-04", "04 — Réunions et comptes rendus", null, 30),
    folder(W, "o-07", "07 — Ressources partagées", null, 40, "readonly"),
  ];
  const files = makeFiles(
    W,
    {
      "o-01": [["Note de cadrage — gouvernance coopérative.pdf"], ["Carte des instances.pptx"]],
      "o-02": [["Proposition d'accompagnement.pdf"], ["Convention signée.pdf", { client: true }]],
      "o-03": [["Questionnaire sociétaires — brouillon.docx", { hidden: true }], ["Statuts de la coopérative.pdf", { client: true }], ["Photo — assemblée générale.jpg", { client: true }]],
      "o-04": [["CR réunion de lancement.pdf"], ["Calendrier des instances 2027.xlsx"]],
      "o-07": [["Guide de l'espace client.pdf"], ["Méthode Alterinno — les cinq étapes.pdf"]],
    },
    CONSULTANT_NAME,
    "Julien Garnier",
  );

  const base = ravel().steps.map((s) => ({ ...s, fileIds: [] as string[] }));
  const steps: JourneyStep[] = base.map((s, i) => ({
    ...s,
    progress: i === 0 ? 70 : 0,
    status: i === 0 ? "current" : "upcoming",
    consultantNote:
      i === 0
        ? "Entretiens avec le conseil d'administration terminés ; questionnaire sociétaires en préparation."
        : "Étape à venir.",
    deadlines: i === 0 ? [{ label: "Diffusion du questionnaire", date: iso(12) }] : s.deadlines.map((d) => ({ ...d, date: iso(60 + i * 40) })),
  }));

  return {
    id: W,
    slug: "cooperative-ondine",
    company: "Coopérative Ondine",
    sector: "Coopérative agricole — 120 sociétaires",
    contactName: "Julien Garnier",
    mission: "Gouvernance coopérative et implication des sociétaires",
    missionProgress: 14,
    quotaBytes: 10 * 1024 ** 3,
    archiveBytes: 180 * 1024 ** 2,
    createdAt: iso(-40),
    folders,
    files,
    actions: [
      { id: `${W}-a1`, workspaceId: W, title: "Relire le questionnaire sociétaires", description: "Vérifier la formulation des 18 questions.", owner: "Julien Garnier", dueDate: iso(5), priority: "haute", status: "doing", stepKey: "eclairer" },
      { id: `${W}-a2`, workspaceId: W, title: "Transmettre la liste des sociétaires actifs", description: "Export à jour avec adresses e-mail.", owner: "Julien Garnier", dueDate: iso(3), priority: "moyenne", status: "todo", stepKey: "eclairer" },
      { id: `${W}-a3`, workspaceId: W, title: "Préparer la restitution au conseil", description: "Synthèse des entretiens.", owner: CONSULTANT_NAME, dueDate: iso(20), priority: "moyenne", status: "todo", stepKey: "eclairer" },
    ],
    steps,
    goals: [
      { id: "og1", workspaceId: W, title: "Mieux associer les sociétaires aux décisions", indicator: "Taux de participation à l'AG", target: "45 %", current: 28, stepKey: "aligner" },
    ],
    appointments: [
      { id: "oa1", workspaceId: W, date: iso(8, 10, 0), durationMin: 60, type: "Visioconférence", consultant: CONSULTANT_NAME, objective: "Validation du questionnaire sociétaires", status: "confirmé" },
      { id: "oa2", workspaceId: W, date: iso(-15, 14, 0), durationMin: 180, type: "Sur site", consultant: CONSULTANT_NAME, objective: "Entretiens conseil d'administration", status: "passé" },
    ],
    conversations: [
      { id: "oc1", workspaceId: W, subject: "Questionnaire sociétaires", consultant: CONSULTANT_NAME, unread: 1, messages: [{ id: "om1", authorRole: "consultant", authorName: CONSULTANT_NAME, body: "Bonjour Julien, la version 2 du questionnaire arrive cette semaine.", sentAt: iso(-1, 10, 0) }] },
    ],
    notifications: [
      { id: "on1", workspaceId: W, kind: "message", title: "Vous avez reçu un nouveau message", detail: "Claire Morel — Questionnaire sociétaires", createdAt: iso(-1, 10, 0), read: false, href: "/espace/messagerie" },
    ],
    contactRequests: [
      { id: "oq1", workspaceId: W, subject: "Ajouter notre trésorière à l'espace", category: "Question sur mon accompagnement", message: "Est-il possible de donner un accès à Mme Roux, trésorière ?", createdAt: iso(-1, 17, 30), status: "nouvelle" },
    ],
    activity: [
      { id: "oe1", workspaceId: W, actor: "Julien Garnier", verb: "a déposé", target: "Statuts de la coopérative.pdf", at: iso(-4, 9, 0) },
    ],
    sessions: [{ id: "os1", device: "Windows · Chrome", location: "Angers, France", lastActive: iso(0), current: true }],
    notificationPrefs: { documents: true, messages: true, rendezVous: true, actions: true, resume: true },
  };
}

/* ------------------------------------------------------------------ */
/*  Espace 3 — Maison Lisière (suivie par Thomas Petit, pas par Claire) */
/* ------------------------------------------------------------------ */

function lisiere(): Workspace {
  const W = "ws-lisiere";
  const base = ondine();
  const folders: Folder[] = [
    folder(W, "l-01", "01 — Accompagnement stratégique", null, 20, "client", "teal"),
    folder(W, "l-02", "02 — Documents administratifs", null, 20),
    folder(W, "l-05", "05 — Formation", null, 15, "client", "berry"),
    folder(W, "l-07", "07 — Ressources partagées", null, 20, "readonly"),
  ];
  const files = makeFiles(
    W,
    {
      "l-01": [["Note de cadrage — transmission de l'entreprise.pdf"]],
      "l-02": [["Proposition d'accompagnement.pdf"], ["Kbis.pdf", { client: true }]],
      "l-05": [["Programme — management de proximité.pdf"]],
      "l-07": [["Guide de l'espace client.pdf"]],
    },
    "Thomas Petit",
    "Camille Roy",
  );
  return {
    ...base,
    id: W,
    slug: "maison-lisiere",
    company: "Maison Lisière",
    sector: "Hôtellerie-restauration — 22 salariés",
    contactName: "Camille Roy",
    mission: "Préparer la transmission et faire monter le second en compétences",
    missionProgress: 8,
    archiveBytes: 40 * 1024 ** 2,
    createdAt: iso(-20),
    folders,
    files,
    actions: [{ id: `${W}-a1`, workspaceId: W, title: "Lister les responsabilités à transmettre", description: "Première version à partager avant l'atelier.", owner: "Camille Roy", dueDate: iso(6), priority: "haute", status: "todo", stepKey: "eclairer" }],
    goals: [],
    appointments: [{ id: "la1", workspaceId: W, date: iso(5, 9, 30), durationMin: 120, type: "Sur site", consultant: "Thomas Petit", objective: "Atelier de lancement", status: "confirmé" }],
    conversations: [{ id: "lc1", workspaceId: W, subject: "Lancement de l'accompagnement", consultant: "Thomas Petit", unread: 0, messages: [{ id: "lm1", authorRole: "consultant", authorName: "Thomas Petit", body: "Bonjour Camille, votre espace est prêt. À jeudi pour l'atelier de lancement.", sentAt: iso(-3, 9, 0) }] }],
    notifications: [],
    contactRequests: [],
    activity: [{ id: "le1", workspaceId: W, actor: "Lucie", verb: "a créé l'espace", target: "Maison Lisière", at: iso(-20, 10, 0) }],
    sessions: [],
  };
}

export function seedWorkspaces(): Record<string, Workspace> {
  const r = ravel();
  // Volume total affiché ≈ 2,4 Go : documents listés + versions et archives.
  const listed = r.files.reduce((s, f) => s + f.size, 0);
  r.archiveBytes = Math.max(0, Math.round(2.4 * 1024 ** 3) - listed);
  const o = ondine();
  const l = lisiere();
  return { [r.id]: r, [o.id]: o, [l.id]: l };
}

export function seedAudit(): AuditEntry[] {
  const rows: [number, number, string, AuditEntry["actorRole"], string, string, string | undefined, AuditEntry["category"], AuditEntry["outcome"]][] = [
    [0, 8.9, CONSULTANT_NAME, "consultant", "Dépôt de document", "Schéma de gouvernance.png", "ws-ravel", "document", "autorisé"],
    [0, 8.5, "Lucie", "super_admin", "Connexion", "Google", undefined, "connexion", "autorisé"],
    [-1, 18, "Sophie Lemaire", "client_admin", "Consultation de document", "Feuille de route stratégique 2027.pdf", "ws-ravel", "document", "autorisé"],
    [-1, 17.5, "Marc Delorme", "client_member", "Tentative d'accès", "Espace Coopérative Ondine", "ws-ondine", "connexion", "refusé"],
    [-2, 11.2, CONSULTANT_NAME, "consultant", "Mise à jour", "Plan d'action global.xlsx", "ws-ravel", "document", "autorisé"],
    [-2, 9, "Lucie", "super_admin", "Invitation envoyée", "nadia.benali@atelier-ravel.fr", "ws-ravel", "utilisateur", "autorisé"],
    [-4, 16.3, "Thomas Petit", "consultant", "Partage avec le client", "Évaluation à chaud — session 1.xlsx", "ws-ravel", "partage", "autorisé"],
    [-4, 9, "Julien Garnier", "client_admin", "Dépôt de document", "Statuts de la coopérative.pdf", "ws-ondine", "document", "autorisé"],
    [-9, 14, "Lucie", "super_admin", "Attribution consultant", "Thomas Petit → Maison Lisière", "ws-lisiere", "attribution", "autorisé"],
    [-20, 10, "Lucie", "super_admin", "Création d'espace client", "Maison Lisière", "ws-lisiere", "entreprise", "autorisé"],
  ];
  return rows.map(([d, h, actor, actorRole, action, target, workspaceId, category, outcome], i) => ({
    id: `au-${i}`,
    at: iso(d, Math.floor(h), Math.round((h % 1) * 60)),
    actor,
    actorRole,
    action,
    target,
    workspaceId,
    category,
    outcome,
  }));
}
