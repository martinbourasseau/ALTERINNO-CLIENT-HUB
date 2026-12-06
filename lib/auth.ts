/**
 * Couche d'authentification.
 *
 * Le prototype utilise `DemoAuthProvider` : aucune vérification réelle,
 * on ouvre un compte de démonstration. L'interface `AuthProvider` est le point
 * de branchement prévu pour la production (Auth.js / NextAuth avec les
 * fournisseurs Google et Apple, ou un IdP type Keycloak / Cognito) :
 *
 *   - signIn("google" | "apple") → redirection OAuth 2.0 / OIDC (PKCE)
 *   - signIn("password") → vérification serveur (hash Argon2id), MFA facultative
 *   - la session devient un cookie httpOnly, Secure, SameSite=Lax signé côté serveur
 *   - `proxy.ts` vérifie alors la signature au lieu de la simple présence du cookie
 */

import type { AppRole } from "./types";
import { zoneOf } from "./permissions";

export type AuthMethod = "google" | "apple" | "password";

export interface SignInInput {
  method: AuthMethod;
  email?: string;
  password?: string;
  remember?: boolean;
  /** Démo uniquement : choisir le profil à ouvrir. */
  demoProfile?: DemoProfile;
}

export type DemoProfile = "super_admin" | "consultant" | "client_admin" | "client_member";

export interface SessionInfo {
  userId: string;
  role: AppRole;
  method: AuthMethod;
  remember: boolean;
  startedAt: string;
}

export interface AuthProvider {
  readonly isDemo: boolean;
  signIn(input: SignInInput): Promise<SessionInfo>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
}

export const SESSION_COOKIE = "ach_session";

export const DEMO_ACCOUNTS: Record<DemoProfile, { userId: string; role: AppRole; email: string }> = {
  super_admin: { userId: "u-lucie", role: "super_admin", email: "lucie@alterinno.fr" },
  consultant: { userId: "u-claire", role: "consultant", email: "claire.morel@alterinno.fr" },
  client_admin: { userId: "u-sophie", role: "client_admin", email: "sophie.lemaire@atelier-ravel.fr" },
  client_member: { userId: "u-marc", role: "client_member", email: "marc.delorme@atelier-ravel.fr" },
};

function setCookie(value: string | null, remember: boolean) {
  if (typeof document === "undefined") return;
  if (value === null) {
    document.cookie = `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
    return;
  }
  const maxAge = remember ? `; Max-Age=${60 * 60 * 24 * 30}` : "";
  document.cookie = `${SESSION_COOKIE}=${value}; Path=/; SameSite=Lax${maxAge}`;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class DemoAuthProvider implements AuthProvider {
  readonly isDemo = true;

  async signIn(input: SignInInput): Promise<SessionInfo> {
    await wait(input.method === "password" ? 700 : 900);
    if (input.method === "password") {
      if (!input.email || !/^\S+@\S+\.\S+$/.test(input.email)) throw new Error("Saisissez une adresse e-mail valide.");
      if (!input.password || input.password.length < 4) throw new Error("Saisissez votre mot de passe.");
    }
    const account = DEMO_ACCOUNTS[input.demoProfile ?? "client_admin"];
    const session: SessionInfo = {
      ...account,
      method: input.method,
      remember: !!input.remember,
      startedAt: new Date().toISOString(),
    };
    setCookie(zoneOf(account.role), session.remember);
    return session;
  }

  async signOut() {
    setCookie(null, false);
  }

  async requestPasswordReset(email: string) {
    await wait(600);
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Saisissez une adresse e-mail valide.");
  }
}

export const auth: AuthProvider = new DemoAuthProvider();
