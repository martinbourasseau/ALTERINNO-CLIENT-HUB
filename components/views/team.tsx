"use client";

import { UserPlus } from "lucide-react";
import { Avatar, Badge, Button, DemoNote, PageHeader, toast } from "@/components/ui";
import { useCurrentUser, useWorkspace } from "@/lib/hooks";
import { ROLE_LABEL } from "@/lib/permissions";
import { useStore } from "@/lib/store";
import { InviteModal } from "./admin";
import { useState } from "react";

/** Gestion de l'équipe par l'administrateur client (client_admin uniquement). */
export function TeamView() {
  const me = useCurrentUser();
  const { ws } = useWorkspace();
  const users = useStore((s) => s.users);
  const invite = useStore((s) => s.inviteUser);
  const setRole = useStore((s) => s.setUserRole);
  const setStatus = useStore((s) => s.setUserStatus);
  const addAudit = useStore((s) => s.addAudit);
  const [open, setOpen] = useState(false);
  if (!ws || !me) return null;
  if (me.role !== "client_admin")
    return <DemoNote>Cette page est réservée à l&apos;administrateur de l&apos;espace de votre entreprise.</DemoNote>;
  const team = users.filter((u) => u.workspaceId === ws.id);
  const consultants = users.filter((u) => u.role === "consultant" && u.workspaceIds?.includes(ws.id));
  const actor = `${me.firstName} ${me.lastName}`;

  return (
    <>
      <PageHeader
        title="Mon équipe"
        description={`Les personnes de ${ws.company} qui ont accès à cet espace. Vous pouvez inviter vos collègues et choisir leur niveau d'accès.`}
        actions={<Button variant="primary" icon={<UserPlus className="size-4" />} onClick={() => setOpen(true)}>Inviter un collègue</Button>}
      />
      <div className="overflow-hidden rounded-xl border border-line bg-white">
        <ul className="divide-y divide-line">
          {team.map((u) => {
            const self = u.id === me.id;
            return (
              <li key={u.id} className="flex flex-wrap items-center gap-4 px-5 py-3.5">
                <Avatar name={`${u.firstName} ${u.lastName}`} color={u.avatarColor} size={34} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold">{u.firstName} {u.lastName}{self && <span className="ml-1.5 text-[12px] font-medium text-mute">(vous)</span>}</p>
                  <p className="text-[12.5px] text-mute">{u.title ? `${u.title} · ` : ""}{u.email}</p>
                </div>
                <Badge tone={u.status === "invité" ? "sun" : u.status === "désactivé" ? "berry" : "teal"} dot>{u.status === "invité" ? "Invité" : u.status === "désactivé" ? "Accès retiré" : "Actif"}</Badge>
                {self ? (
                  <Badge tone="teal">{ROLE_LABEL[u.role]}</Badge>
                ) : (
                  <>
                    <select
                      value={u.role}
                      aria-label={`Accès de ${u.firstName}`}
                      onChange={(e) => {
                        const r = e.target.value as "client_admin" | "client_member";
                        setRole(u.id, r);
                        addAudit({ actor, actorRole: me.role, action: "Changement de rôle", target: `${u.firstName} ${u.lastName} → ${ROLE_LABEL[r]}`, workspaceId: ws.id, category: "utilisateur", outcome: "autorisé" });
                        toast({ tone: "success", title: "Accès mis à jour" });
                      }}
                      className="h-8 rounded-md border border-line bg-white px-2 text-[12.5px] font-semibold focus:border-teal focus:outline-none"
                    >
                      <option value="client_admin">Administrateur</option>
                      <option value="client_member">Membre</option>
                    </select>
                    <Button size="sm" variant="ghost" className={u.status === "désactivé" ? "" : "!text-berry"} onClick={() => { setStatus(u.id, u.status === "désactivé" ? "actif" : "désactivé"); toast({ tone: "success", title: u.status === "désactivé" ? "Accès rétabli" : "Accès retiré" }); }}>
                      {u.status === "désactivé" ? "Rétablir" : "Retirer l'accès"}
                    </Button>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mb-2 mt-6 text-[12px] font-semibold text-mute">Consultants Alterinno qui suivent votre entreprise</p>
      <div className="flex flex-wrap gap-2">
        {consultants.map((c) => (
          <span key={c.id} className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3 text-[13px] font-medium">
            <Avatar name={`${c.firstName} ${c.lastName}`} color={c.avatarColor} size={24} /> {c.firstName} {c.lastName}
          </span>
        ))}
      </div>
      <DemoNote className="mt-6">Un membre peut consulter les documents partagés, déposer des fichiers, suivre le parcours et écrire aux consultants. Seul un administrateur peut inviter et gérer l&apos;équipe.</DemoNote>
      <InviteModal
        open={open}
        onClose={() => setOpen(false)}
        roles={["client_member", "client_admin"]}
        fixedWorkspaceId={ws.id}
        onInvite={(d) => {
          invite(d);
          addAudit({ actor, actorRole: me.role, action: "Invitation envoyée", target: d.email, workspaceId: ws.id, category: "utilisateur", outcome: "autorisé" });
        }}
      />
    </>
  );
}
