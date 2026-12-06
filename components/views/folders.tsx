"use client";

import { Explorer } from "@/components/files/explorer";
import { PageHeader } from "@/components/ui";
import { useWorkspace } from "@/lib/hooks";

export function FoldersView() {
  const { ws, user } = useWorkspace();
  return (
    <>
      <PageHeader
        title={user?.role === "consultant" ? "Dossiers" : "Mes dossiers"}
        description={
          user?.role === "consultant"
            ? `Arborescence complète de l'espace ${ws?.company ?? ""}, documents internes compris.`
            : "L'ensemble de vos répertoires, organisés par Alterinno. Glissez un fichier sur un dossier pour le déplacer, clic droit pour plus d'actions."
        }
      />
      <Explorer />
    </>
  );
}
