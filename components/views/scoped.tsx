"use client";

import type { ReactNode } from "react";
import { CompanyChips } from "./admin";

/** Écran travaillant sur une entreprise : sélecteur d'entreprise puis l'écran partagé. */
export function Scoped({ children }: { children: ReactNode }) {
  return (
    <>
      <CompanyChips />
      {children}
    </>
  );
}
