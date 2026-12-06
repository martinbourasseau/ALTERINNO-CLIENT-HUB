import { describe, expect, it } from "vitest";
import { DEMO_USERS, seedWorkspaces } from "@/lib/seed";
import { CAN, canAccessWorkspace, canEditFile, canManageFolder, routeAllowed, visibleFiles } from "@/lib/permissions";
import type { User } from "@/lib/types";

/**
 * Tests d'isolation sur la couche de permissions de la démo.
 * Les mêmes scénarios seront rejoués contre Supabase (RLS + Storage) en production.
 */
const ws = seedWorkspaces();
const user = (id: string) => DEMO_USERS.find((u) => u.id === id)!;
const sophie = user("u-sophie"); // client_admin — Atelier Ravel
const marc = user("u-marc"); // client_member — Atelier Ravel
const julien = user("u-julien"); // client_admin — Coopérative Ondine
const claire = user("u-claire"); // consultante — Ravel + Ondine
const thomas = user("u-thomas"); // consultant — Ravel + Lisière
const lucie = user("u-lucie"); // super_admin

describe("isolation des entreprises", () => {
  it("un client n'accède jamais à l'espace d'une autre entreprise", () => {
    for (const client of DEMO_USERS.filter((u) => u.role === "client_admin" || u.role === "client_member")) {
      for (const w of Object.values(ws)) {
        expect(canAccessWorkspace(client, w.id)).toBe(client.workspaceId === w.id);
        if (client.workspaceId !== w.id) expect(visibleFiles(client, w)).toHaveLength(0);
      }
    }
  });

  it("aucun fichier visible par un client n'appartient à une autre entreprise", () => {
    const seen = Object.values(ws).flatMap((w) => visibleFiles(julien, w));
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((f) => f.workspaceId === "ws-ondine")).toBe(true);
  });

  it("un client ne voit jamais un document interne", () => {
    const ravel = ws["ws-ravel"];
    expect(ravel.files.some((f) => !f.sharedWithClient)).toBe(true);
    for (const u of [sophie, marc]) expect(visibleFiles(u, ravel).every((f) => f.sharedWithClient)).toBe(true);
    expect(visibleFiles(sophie, ravel)).toHaveLength(48);
  });

  it("un consultant ne voit que les entreprises qui lui sont attribuées", () => {
    expect(canAccessWorkspace(claire, "ws-ravel")).toBe(true);
    expect(canAccessWorkspace(claire, "ws-lisiere")).toBe(false);
    expect(canAccessWorkspace(thomas, "ws-ondine")).toBe(false);
    expect(visibleFiles(claire, ws["ws-lisiere"])).toHaveLength(0);
  });

  it("la super administratrice accède à toutes les entreprises", () => {
    for (const w of Object.values(ws)) expect(canAccessWorkspace(lucie, w.id)).toBe(true);
  });

  it("un compte désactivé perd tout accès", () => {
    const off: User = { ...sophie, status: "désactivé" };
    expect(canAccessWorkspace(off, "ws-ravel")).toBe(false);
  });

  it("un espace inexistant n'est accessible à personne d'autre que l'administration", () => {
    expect(canAccessWorkspace(sophie, "ws-inconnu")).toBe(false);
    expect(canAccessWorkspace(claire, "ws-inconnu")).toBe(false);
  });
});

describe("rôles et zones", () => {
  it("chaque zone refuse les autres rôles", () => {
    expect(routeAllowed("client_admin", "/admin")).toBe(false);
    expect(routeAllowed("client_member", "/consultant")).toBe(false);
    expect(routeAllowed("consultant", "/admin/utilisateurs")).toBe(false);
    expect(routeAllowed("super_admin", "/admin")).toBe(true);
    expect(routeAllowed("consultant", "/consultant")).toBe(true);
    expect(routeAllowed("client_member", "/espace")).toBe(true);
    expect(routeAllowed(undefined, "/espace")).toBe(false);
  });

  it("seule l'administration gère utilisateurs, entreprises, attributions et historique", () => {
    for (const u of [claire, sophie, marc]) {
      expect(CAN.manageUsers(u.role)).toBe(false);
      expect(CAN.manageCompanies(u.role)).toBe(false);
      expect(CAN.assignConsultants(u.role)).toBe(false);
      expect(CAN.viewAudit(u.role)).toBe(false);
    }
    expect(CAN.manageUsers(lucie.role)).toBe(true);
  });

  it("un membre client ne peut ni supprimer ni gérer l'équipe", () => {
    const ravel = ws["ws-ravel"];
    const own = ravel.files.find((f) => f.ownerRole === "client" && ravel.folders.find((d) => d.id === f.folderId)?.access === "client")!;
    const folder = ravel.folders.find((d) => d.id === own.folderId);
    expect(canEditFile(sophie, own, folder)).toBe(true);
    expect(canEditFile(marc, own, folder)).toBe(false);
    expect(canManageFolder(marc, ravel.folders.find((d) => d.parentId)!)).toBe(false);
    expect(CAN.inviteTeam(marc.role)).toBe(false);
    expect(CAN.inviteTeam(sophie.role)).toBe(true);
  });
});
