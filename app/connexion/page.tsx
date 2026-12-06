"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Eye, EyeOff, FolderClosed, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { BootScreen } from "@/components/boot-screen";
import { Logo, LogoMark } from "@/components/logo";
import { Button, EASE, Field, Input, Modal, cx } from "@/components/ui";
import { DEMO_ACCOUNTS, auth, type AuthMethod, type DemoProfile } from "@/lib/auth";
import { ZONE_BASE, zoneOf } from "@/lib/permissions";
import { useStore } from "@/lib/store";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.8l4-3Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1c.9-2.8 3.5-4.9 6.6-4.9Z" />
    </svg>
  );
}
function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden fill="currentColor">
      <path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.5 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4Zm-2.6-7.6c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.4-.6 3.1-1.5Z" />
    </svg>
  );
}

type View = "signin" | "forgot";

const PROFILES: { id: DemoProfile; name: string; role: string }[] = [
  { id: "super_admin", name: "Lucie", role: "Administratrice Alterinno" },
  { id: "consultant", name: "Claire Morel", role: "Consultante" },
  { id: "client_admin", name: "Sophie Lemaire", role: "Client · administratrice" },
  { id: "client_member", name: "Marc Delorme", role: "Client · membre" },
];

export default function ConnexionPage() {
  const router = useRouter();
  const setSession = useStore((s) => s.setSession);
  const [view, setView] = useState<View>("signin");
  const [profile, setProfile] = useState<DemoProfile>("client_admin");
  const [email, setEmail] = useState("sophie.lemaire@atelier-ravel.fr");
  const [password, setPassword] = useState("demo-alterinno");
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(true);
  const [pending, setPending] = useState<AuthMethod | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [booting, setBooting] = useState(false);
  const [legal, setLegal] = useState<null | "cgu" | "privacy">(null);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);

  const pickProfile = (p: DemoProfile) => {
    setProfile(p);
    setEmail(DEMO_ACCOUNTS[p].email);
  };

  async function signIn(method: AuthMethod, e?: FormEvent) {
    e?.preventDefault();
    setError(null);
    setPending(method);
    try {
      const session = await auth.signIn({ method, email, password, remember, demoProfile: profile });
      setSession(session);
      setBooting(true);
      const suite = new URLSearchParams(window.location.search).get("suite");
      // Aiguillage par rôle (en production : rôle lu côté serveur après authentification).
      const base = ZONE_BASE[zoneOf(session.role)];
      setTimeout(() => router.replace(suite?.startsWith(base) ? suite : base), 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connexion impossible.");
      setPending(null);
    }
  }

  async function sendReset(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setPending("password");
    try {
      await auth.requestPasswordReset(resetEmail);
      setResetSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setPending(null);
    }
  }

  if (booting) return <BootScreen />;

  return (
    <main className="grid min-h-dvh bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Formulaire */}
      <div className="flex flex-col px-6 py-8 sm:px-12 lg:px-16">
        <Logo height={34} />

        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-12">
          <AnimatePresence mode="wait" initial={false}>
            {view === "signin" ? (
              <motion.div key="signin" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.22, ease: EASE }}>
                <h1 className="font-display text-[30px] font-semibold leading-tight tracking-[-0.025em]">Votre espace personnel</h1>
                <p className="mt-2 text-[14.5px] leading-relaxed text-mute">Retrouvez vos documents, vos échanges et le suivi de votre accompagnement.</p>

                <div className="mt-7">
                  <p className="mb-2 text-[12px] font-semibold text-ink-soft">Compte de démonstration — même adresse pour tous, aiguillage selon le rôle</p>
                  <div role="radiogroup" aria-label="Profil de démonstration" className="grid grid-cols-2 gap-2">
                    {PROFILES.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={profile === p.id}
                        onClick={() => pickProfile(p.id)}
                        className={cx(
                          "rounded-lg border px-3 py-2 text-left transition-[border-color,background,box-shadow] duration-150",
                          profile === p.id ? "border-teal bg-teal-wash/60 shadow-[0_0_0_3px_rgb(64_191_192/0.15)]" : "border-line hover:border-line-strong",
                        )}
                      >
                        <span className="block text-[13px] font-semibold text-ink">{p.name}</span>
                        <span className="block text-[11.5px] text-mute">{p.role}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-6 grid gap-2.5">
                  <Button size="lg" variant="secondary" icon={<GoogleIcon />} loading={pending === "google"} disabled={!!pending} onClick={() => signIn("google")}>
                    Continuer avec Google
                  </Button>
                  <Button size="lg" variant="secondary" icon={<AppleIcon />} loading={pending === "apple"} disabled={!!pending} onClick={() => signIn("apple")}>
                    Continuer avec Apple
                  </Button>
                </div>

                <div className="my-6 flex items-center gap-3 text-[12px] text-mute">
                  <span className="h-px flex-1 bg-line" />
                  ou avec votre e-mail
                  <span className="h-px flex-1 bg-line" />
                </div>

                <form className="space-y-4" onSubmit={(e) => signIn("password", e)} noValidate>
                  <Field label="Adresse e-mail" htmlFor="email">
                    <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </Field>
                  <Field label="Mot de passe" htmlFor="password">
                    <div className="relative">
                      <Input id="password" type={showPwd ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="pr-10" />
                      <button type="button" onClick={() => setShowPwd((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-mute hover:text-ink" aria-label={showPwd ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
                        {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </Field>
                  <div className="flex items-center justify-between">
                    <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink-soft">
                      <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-4 rounded border-line accent-[#40bfc0]" />
                      Se souvenir de moi
                    </label>
                    <button type="button" className="text-[13px] font-semibold text-teal-deep hover:underline" onClick={() => { setView("forgot"); setResetEmail(email); setError(null); }}>
                      Mot de passe oublié ?
                    </button>
                  </div>
                  {error && <p role="alert" className="rounded-md bg-berry-wash px-3 py-2 text-[13px] font-medium text-berry">{error}</p>}
                  <Button type="submit" size="lg" variant="primary" className="w-full" loading={pending === "password"} disabled={!!pending}>
                    Se connecter <ArrowRight className="size-4" />
                  </Button>
                </form>

                <p className="mt-6 text-[12px] leading-relaxed text-mute">
                  Prototype de démonstration : les boutons Google et Apple ouvrent un compte fictif, aucune authentification réelle n&apos;est configurée.
                </p>
              </motion.div>
            ) : (
              <motion.div key="forgot" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.22, ease: EASE }}>
                <button className="mb-6 inline-flex items-center gap-1.5 text-[13px] font-semibold text-mute hover:text-ink" onClick={() => { setView("signin"); setResetSent(false); setError(null); }}>
                  <ArrowLeft className="size-4" /> Retour à la connexion
                </button>
                <h1 className="font-display text-[26px] font-semibold tracking-[-0.02em]">Réinitialiser le mot de passe</h1>
                {resetSent ? (
                  <div className="mt-5 rounded-lg border border-line bg-paper p-4 text-[13.5px] text-ink-soft">
                    Si un compte correspond à <strong className="text-ink">{resetEmail}</strong>, un lien de réinitialisation lui serait envoyé. <span className="text-mute">(Simulation : aucun e-mail n&apos;est envoyé.)</span>
                  </div>
                ) : (
                  <form className="mt-5 space-y-4" onSubmit={sendReset} noValidate>
                    <p className="text-[14px] text-mute">Indiquez l&apos;adresse e-mail de votre compte. Nous vous enverrons un lien pour choisir un nouveau mot de passe.</p>
                    <Field label="Adresse e-mail" htmlFor="reset">
                      <Input id="reset" type="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} />
                    </Field>
                    {error && <p role="alert" className="text-[13px] font-medium text-berry">{error}</p>}
                    <Button type="submit" variant="primary" size="lg" className="w-full" loading={pending === "password"}>
                      Envoyer le lien
                    </Button>
                  </form>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <footer className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-mute">
          <span>© {new Date().getFullYear()} Alterinno</span>
          <button className="hover:text-ink" onClick={() => setLegal("cgu")}>Conditions d&apos;utilisation</button>
          <button className="hover:text-ink" onClick={() => setLegal("privacy")}>Confidentialité</button>
        </footer>
      </div>

      {/* Aperçu de l'espace */}
      <aside className="relative hidden overflow-hidden border-l border-line bg-paper lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,#e3e5e3_1px,transparent_0)] [background-size:22px_22px] opacity-70" aria-hidden />
        <LogoMark size={520} className="absolute -bottom-32 -right-28 opacity-[0.05]" />
        <div className="relative flex h-full flex-col justify-center px-14 xl:px-20">
          <ServerPreview />
        </div>
      </aside>

      <Modal open={legal !== null} onClose={() => setLegal(null)} title={legal === "cgu" ? "Conditions d'utilisation" : "Confidentialité"}>
        <div className="space-y-3 text-[13.5px] leading-relaxed text-ink-soft">
          {legal === "cgu" ? (
            <>
              <p>Cet espace est un prototype de démonstration d&apos;Alterinno Client Hub. Les données affichées sont fictives et stockées uniquement dans votre navigateur.</p>
              <p>La version de production précisera les conditions d&apos;accès, la durée de conservation des documents et les engagements de service.</p>
            </>
          ) : (
            <>
              <p>Dans ce prototype, aucune donnée ne quitte votre navigateur : les documents déposés restent en mémoire locale et disparaissent à la fermeture de l&apos;onglet.</p>
              <p>La version de production reposera sur un hébergement privé, un contrôle d&apos;accès côté serveur, des journaux d&apos;audit et une politique de confidentialité conforme au RGPD.</p>
            </>
          )}
        </div>
      </Modal>
    </main>
  );
}

function ServerPreview() {
  const rows = [
    "01 — Accompagnement stratégique",
    "02 — Documents administratifs",
    "03 — Diagnostic organisationnel",
    "04 — Réunions et comptes rendus",
    "05 — Formation",
  ];
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.15, ease: EASE }} className="w-full max-w-[520px]">
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-float">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Lock className="size-3.5 text-teal-deep" />
            <span className="font-mono text-[12px] text-ink-soft">espace / atelier-ravel</span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-teal-deep">
            <span className="pulse-dot size-1.5 rounded-full bg-teal text-teal" /> Synchronisé
          </span>
        </div>
        <ul className="divide-y divide-line">
          {rows.map((r, i) => (
            <motion.li key={r} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + i * 0.06, duration: 0.4, ease: EASE }} className="flex items-center gap-3 px-5 py-3">
              <FolderClosed className={cx("size-4", i === 0 ? "text-teal-deep" : "text-mute")} />
              <span className="flex-1 text-[13.5px] font-medium text-ink">{r}</span>
              <span className="num text-[12px] text-mute">{[10, 7, 10, 6, 7][i]} éléments</span>
            </motion.li>
          ))}
        </ul>
        <div className="border-t border-line bg-paper px-5 py-4">
          <div className="mb-2 flex items-baseline justify-between text-[12px]">
            <span className="font-semibold text-ink-soft">Stockage</span>
            <span className="num text-mute">2,4 Go sur 10 Go</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-mist">
            <motion.div className="h-full rounded-full bg-teal" initial={{ width: 0 }} animate={{ width: "24%" }} transition={{ delay: 0.7, duration: 1, ease: EASE }} />
          </div>
        </div>
      </div>
      <p className="mt-8 max-w-[44ch] font-display text-[22px] font-medium leading-snug tracking-[-0.015em] text-ink">
        Un espace privé où Alterinno centralise tout ce qui concerne votre accompagnement.
      </p>
      <p className="mt-3 max-w-[48ch] text-[13.5px] text-mute">Dossiers, comptes rendus, plan d&apos;action, rendez-vous et échanges avec votre consultant, au même endroit.</p>
    </motion.div>
  );
}
