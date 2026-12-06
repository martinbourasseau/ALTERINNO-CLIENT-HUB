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

export type AuthMethod = "google" | "apple" | "password";

export interface SignInInput {
  method: AuthMethod;
  email?: string;
  password?: string;
  remember?: boolean;
  /** Démo uniquement : choisir le profil à ouvrir. */
  demoProfile?: "client" | "consultant";
}

export interface SessionInfo {
  userId: string;
  role: "client" | "consultant";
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

const DEMO_ACCOUNTS = {
  client: { userId: "u-sophie", role: "client" as const },
  consultant: { userId: "u-claire", role: "consultant" as const },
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
    const account = DEMO_ACCOUNTS[input.demoProfile ?? "client"];
    const session: SessionInfo = {
      ...account,
      method: input.method,
      remember: !!input.remember,
      startedAt: new Date().toISOString(),
    };
    setCookie(account.role, session.remember);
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
