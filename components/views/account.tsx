"use client";

import { Check, Laptop, LogOut, Monitor, ShieldCheck, Smartphone, Upload } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar, Badge, Button, DemoNote, Field, Input, PageHeader, Panel, Toggle, cx, toast } from "@/components/ui";
import { fmtDate, fmtRelative } from "@/lib/format";
import { useCurrentUser, useWorkspace } from "@/lib/hooks";
import { isClient } from "@/lib/permissions";
import { useStore } from "@/lib/store";
import type { User } from "@/lib/types";

const COLORS: User["avatarColor"][] = ["teal", "sun", "berry", "ink"];

export function ProfileView() {
  const user = useCurrentUser();
  const { ws } = useWorkspace();
  const update = useStore((s) => s.updateUser);
  const [form, setForm] = useState<Partial<User>>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (user) setForm(user);
  }, [user]);
  if (!user) return null;
  const dirty = (["firstName", "lastName", "email", "title", "company", "avatarColor"] as const).some((k) => form[k] !== user[k]);
  const emailOk = /^\S+@\S+\.\S+$/.test(form.email ?? "");

  const save = () => {
    if (!emailOk || !form.firstName?.trim() || !form.lastName?.trim()) return;
    setSaving(true);
    setTimeout(() => {
      update(user.id, { firstName: form.firstName!.trim(), lastName: form.lastName!.trim(), email: form.email!.trim(), title: form.title ?? "", company: form.company ?? "", avatarColor: form.avatarColor });
      setSaving(false);
      toast({ tone: "success", title: "Profil enregistré" });
    }, 500);
  };

  return (
    <>
      <PageHeader title="Mon profil" description="Les informations visibles par l'équipe Alterinno dans votre espace." />
      <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <Panel className="h-fit">
          <div className="flex flex-col items-center text-center">
            <Avatar name={`${form.firstName ?? ""} ${form.lastName ?? ""}`} color={form.avatarColor} size={88} />
            <p className="mt-4 font-display text-[18px] font-semibold">{form.firstName} {form.lastName}</p>
            <p className="text-[13px] text-mute">{form.title}{form.company ? ` · ${form.company}` : ""}</p>
            <div className="mt-5 flex gap-2" role="radiogroup" aria-label="Couleur de l'avatar">
              {COLORS.map((c) => (
                <button key={c} role="radio" aria-checked={form.avatarColor === c} aria-label={c} onClick={() => setForm({ ...form, avatarColor: c })} className={cx("flex size-7 items-center justify-center rounded-full ring-offset-2 transition", { teal: "bg-teal", sun: "bg-sun", berry: "bg-berry", ink: "bg-ink" }[c], form.avatarColor === c && "ring-2 ring-ink")}>
                  {form.avatarColor === c && <Check className={cx("size-3.5", c === "sun" || c === "teal" ? "text-ink" : "text-white")} strokeWidth={3} />}
                </button>
              ))}
            </div>
            <Button size="sm" className="mt-4" icon={<Upload className="size-3.5" />} onClick={() => toast({ tone: "info", title: "Import de photo", text: "Disponible dans la version de production." })}>
              Importer une photo
            </Button>
          </div>
          {ws && isClient(user.role) && (
            <dl className="mt-6 space-y-2 border-t border-line pt-4 text-[12.5px]">
              <div className="flex justify-between"><dt className="text-mute">Espace</dt><dd className="font-mono text-[12px]">{ws.slug}</dd></div>
              <div className="flex justify-between"><dt className="text-mute">Créé le</dt><dd>{fmtDate(ws.createdAt)}</dd></div>
              <div className="flex justify-between"><dt className="text-mute">Rôle</dt><dd>Client — titulaire</dd></div>
            </dl>
          )}
        </Panel>
        <Panel title="Informations personnelles">
          <form className="grid gap-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
            <Field label="Prénom" htmlFor="pf" error={!form.firstName?.trim() ? "Champ requis" : undefined}><Input id="pf" value={form.firstName ?? ""} onChange={(e) => setForm({ ...form, firstName: e.target.value })} autoComplete="given-name" /></Field>
            <Field label="Nom" htmlFor="pl" error={!form.lastName?.trim() ? "Champ requis" : undefined}><Input id="pl" value={form.lastName ?? ""} onChange={(e) => setForm({ ...form, lastName: e.target.value })} autoComplete="family-name" /></Field>
            <Field label="E-mail" htmlFor="pe" error={!emailOk ? "Adresse e-mail invalide" : undefined}><Input id="pe" type="email" value={form.email ?? ""} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></Field>
            <Field label="Entreprise" htmlFor="pc"><Input id="pc" value={form.company ?? ""} onChange={(e) => setForm({ ...form, company: e.target.value })} autoComplete="organization" /></Field>
            <Field label="Fonction" htmlFor="pt"><Input id="pt" value={form.title ?? ""} onChange={(e) => setForm({ ...form, title: e.target.value })} autoComplete="organization-title" /></Field>
            <div className="flex items-end justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="ghost" disabled={!dirty} onClick={() => setForm(user)}>Annuler</Button>
              <Button type="submit" variant="primary" disabled={!dirty || !emailOk} loading={saving}>Enregistrer</Button>
            </div>
          </form>
        </Panel>
      </div>
    </>
  );
}

export function SettingsView() {
  const { ws, user } = useWorkspace();
  const setPref = useStore((s) => s.setPref);
  const [pwd, setPwd] = useState({ cur: "", next: "", confirm: "" });
  const [privacy, setPrivacy] = useState({ analytics: false, visibility: true });
  if (!ws || !user) return null;
  const strength = [/.{12,}/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((r) => r.test(pwd.next)).length;
  const pwdOk = pwd.cur && strength >= 3 && pwd.next === pwd.confirm;

  const sections = [
    ["infos", "Informations personnelles"],
    ["notifs", "Préférences de notification"],
    ["password", "Mot de passe"],
    ["connexions", "Connexions"],
    ["privacy", "Confidentialité"],
  ];
  const prefs: [string, string, string][] = [
    ["documents", "Nouveaux documents", "Quand Alterinno dépose ou partage un document."],
    ["messages", "Messages", "Quand vous recevez un nouveau message."],
    ["rendezVous", "Rendez-vous", "Rappel la veille et confirmation des demandes."],
    ["actions", "Plan d'action", "Quand une action vous est attribuée ou arrive à échéance."],
    ["resume", "Résumé hebdomadaire", "Un e-mail chaque lundi avec l'activité de votre espace."],
  ];

  return (
    <>
      <PageHeader title="Paramètres" description="Réglez votre espace selon vos préférences." />
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav className="hidden h-fit space-y-0.5 lg:sticky lg:top-24 lg:block" aria-label="Sections des paramètres">
          {sections.map(([id, l]) => (
            <a key={id} href={`#${id}`} className="block rounded-md px-3 py-2 text-[13px] font-medium text-ink-soft hover:bg-mist hover:text-ink">{l}</a>
          ))}
        </nav>
        <div className="space-y-6">
          <Panel id="infos" title="Informations personnelles">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Avatar name={`${user.firstName} ${user.lastName}`} color={user.avatarColor} size={40} />
                <div>
                  <p className="text-[14px] font-semibold">{user.firstName} {user.lastName}</p>
                  <p className="text-[12.5px] text-mute">{user.email}</p>
                </div>
              </div>
              <Link href="/espace/profil" className="inline-flex h-9 items-center rounded-md border border-line px-3.5 text-[13.5px] font-medium hover:bg-paper">Modifier le profil</Link>
            </div>
          </Panel>

          <Panel id="notifs" title="Préférences de notification" bodyClassName="p-0">
            <ul className="divide-y divide-line">
              {prefs.map(([k, l, d]) => (
                <li key={k} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div>
                    <p className="text-[13.5px] font-semibold">{l}</p>
                    <p className="text-[12.5px] text-mute">{d}</p>
                  </div>
                  <Toggle label={l} checked={!!ws.notificationPrefs[k]} onChange={(v) => setPref(ws.id, k, v)} />
                </li>
              ))}
            </ul>
          </Panel>

          <Panel id="password" title="Mot de passe">
            <form
              className="grid max-w-[520px] gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!pwdOk) return;
                setPwd({ cur: "", next: "", confirm: "" });
                toast({ tone: "success", title: "Mot de passe modifié", text: "Simulation : aucun mot de passe n'est stocké." });
              }}
            >
              <Field label="Mot de passe actuel" htmlFor="sp1"><Input id="sp1" type="password" autoComplete="current-password" value={pwd.cur} onChange={(e) => setPwd({ ...pwd, cur: e.target.value })} /></Field>
              <Field label="Nouveau mot de passe" htmlFor="sp2" hint="12 caractères minimum, avec majuscule, chiffre et symbole.">
                <Input id="sp2" type="password" autoComplete="new-password" value={pwd.next} onChange={(e) => setPwd({ ...pwd, next: e.target.value })} />
              </Field>
              <div className="flex gap-1" aria-label={`Robustesse : ${strength} sur 4`}>
                {[0, 1, 2, 3].map((i) => <span key={i} className={cx("h-1 flex-1 rounded-full", i < strength ? (strength >= 3 ? "bg-teal" : "bg-sun") : "bg-mist")} />)}
              </div>
              <Field label="Confirmer" htmlFor="sp3" error={pwd.confirm && pwd.confirm !== pwd.next ? "Les deux mots de passe ne correspondent pas." : undefined}>
                <Input id="sp3" type="password" autoComplete="new-password" value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} />
              </Field>
              <div><Button type="submit" variant="primary" disabled={!pwdOk}>Mettre à jour</Button></div>
            </form>
          </Panel>

          <Panel id="connexions" title="Connexions" bodyClassName="p-0">
            <ul className="divide-y divide-line">
              {[
                ["Google", "Connexion via votre compte Google", true],
                ["Apple", "Connexion via votre identifiant Apple", false],
                ["E-mail et mot de passe", user.email, true],
              ].map(([n, d, on]) => (
                <li key={n as string} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div>
                    <p className="text-[13.5px] font-semibold">{n}</p>
                    <p className="text-[12.5px] text-mute">{d}</p>
                  </div>
                  {on ? <Badge tone="teal" dot>Liée</Badge> : <Button size="sm" onClick={() => toast({ tone: "info", title: "OAuth non configuré", text: "La liaison Apple sera disponible en production." })}>Lier</Button>}
                </li>
              ))}
            </ul>
          </Panel>

          <Panel id="privacy" title="Confidentialité" bodyClassName="p-0">
            <ul className="divide-y divide-line">
              <li className="flex items-center justify-between gap-4 px-5 py-3.5">
                <div>
                  <p className="text-[13.5px] font-semibold">Mesure d&apos;audience anonyme</p>
                  <p className="text-[12.5px] text-mute">Aide à améliorer l&apos;espace, sans donnée personnelle.</p>
                </div>
                <Toggle label="Mesure d'audience" checked={privacy.analytics} onChange={(v) => setPrivacy({ ...privacy, analytics: v })} />
              </li>
              <li className="flex items-center justify-between gap-4 px-5 py-3.5">
                <div>
                  <p className="text-[13.5px] font-semibold">Afficher mon activité à mon consultant</p>
                  <p className="text-[12.5px] text-mute">Consultations de documents dans le fil d&apos;activité.</p>
                </div>
                <Toggle label="Activité visible" checked={privacy.visibility} onChange={(v) => setPrivacy({ ...privacy, visibility: v })} />
              </li>
              <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <p className="text-[13px] text-mute">Exporter ou supprimer vos données (RGPD)</p>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => toast({ tone: "info", title: "Export simulé", text: "En production, une archive serait préparée." })}>Exporter</Button>
                  <Button size="sm" variant="ghost" className="!text-berry" onClick={() => toast({ tone: "info", title: "Demande simulée", text: "En production, la demande serait transmise à Alterinno." })}>Demander la suppression</Button>
                </div>
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

export function SecurityView() {
  const { ws, user } = useWorkspace();
  const revoke = useStore((s) => s.revokeSession);
  const session = useStore((s) => s.session);
  const [mfa, setMfa] = useState(false);
  if (!ws || !user) return null;
  const icon = (d: string) => (d.includes("iPhone") ? Smartphone : d.includes("Mac") ? Laptop : Monitor);

  return (
    <>
      <PageHeader title="Sécurité" description="Contrôlez les appareils connectés à votre espace et la protection de votre compte." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Panel
            title="Sessions actives"
            action={ws.sessions.filter((s) => !s.current).length > 0 && <Button size="sm" variant="ghost" onClick={() => { ws.sessions.filter((s) => !s.current).forEach((s) => revoke(ws.id, s.id)); toast({ tone: "success", title: "Autres sessions déconnectées" }); }}>Déconnecter les autres</Button>}
            bodyClassName="p-0"
          >
            <ul className="divide-y divide-line">
              {ws.sessions.map((s) => {
                const Icon = icon(s.device);
                return (
                  <li key={s.id} className="flex items-center gap-4 px-5 py-3.5">
                    <span className="flex size-10 items-center justify-center rounded-lg border border-line bg-paper text-ink-soft"><Icon className="size-[18px]" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[13.5px] font-semibold">{s.device} {s.current && <Badge tone="teal" dot>Cet appareil</Badge>}</p>
                      <p className="text-[12.5px] text-mute">{s.location} · {s.current ? "actif maintenant" : `vu ${fmtRelative(s.lastActive)}`}</p>
                    </div>
                    {!s.current && (
                      <Button size="sm" icon={<LogOut className="size-3.5" />} onClick={() => { revoke(ws.id, s.id); toast({ tone: "success", title: "Session déconnectée", text: s.device }); }}>
                        Déconnecter
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </Panel>
          <Panel title="Journal d'accès récent" bodyClassName="p-0">
            <ul className="divide-y divide-line text-[13px]">
              <li className="flex justify-between gap-4 px-5 py-2.5"><span>Connexion ({session?.method === "google" ? "Google" : session?.method === "apple" ? "Apple" : "e-mail"})</span><span className="text-mute">{session ? fmtRelative(session.startedAt) : ""}</span></li>
              {ws.activity.slice(0, 6).map((a) => (
                <li key={a.id} className="flex justify-between gap-4 px-5 py-2.5"><span className="truncate"><span className="font-semibold">{a.actor}</span> {a.verb} {a.target}</span><span className="shrink-0 text-mute">{fmtRelative(a.at)}</span></li>
              ))}
            </ul>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Double authentification">
            <div className="flex items-start justify-between gap-4">
              <p className="text-[13px] text-ink-soft">Un code à usage unique est demandé à chaque nouvelle connexion.</p>
              <Toggle label="Double authentification" checked={mfa} onChange={(v) => { setMfa(v); toast({ tone: "info", title: v ? "Double authentification activée (simulation)" : "Double authentification désactivée" }); }} />
            </div>
          </Panel>
          <Panel title={<span className="flex items-center gap-2 font-display text-[14.5px] font-semibold"><ShieldCheck className="size-4 text-teal-deep" /> Protection de votre espace</span>}>
            <ul className="space-y-2.5 text-[13px] text-ink-soft">
              <li>Espace isolé : seuls vous et vos consultants autorisés y accèdent.</li>
              <li>Documents internes d&apos;Alterinno invisibles tant qu&apos;ils ne sont pas partagés.</li>
              <li>Dossiers de ressources en lecture seule.</li>
            </ul>
            <DemoNote className="mt-4">Prototype : ces règles sont simulées dans le navigateur. La version de production les appliquera côté serveur, avec stockage privé chiffré et journal d&apos;audit.</DemoNote>
          </Panel>
        </div>
      </div>
    </>
  );
}
