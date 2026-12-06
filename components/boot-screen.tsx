"use client";

import { motion } from "framer-motion";
import { Logo } from "./logo";

/** Écran de chargement : ouverture de l'espace. */
export function BootScreen({ label = "Ouverture de votre espace privé" }: { label?: string }) {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white">
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
        <Logo height={44} />
      </motion.div>
      <div className="mt-8 h-[3px] w-44 overflow-hidden rounded-full bg-mist">
        <motion.div className="h-full w-1/3 rounded-full bg-teal" animate={{ x: ["-100%", "300%"] }} transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }} />
      </div>
      <p className="mt-4 text-[12.5px] font-medium text-mute">{label}</p>
    </div>
  );
}
