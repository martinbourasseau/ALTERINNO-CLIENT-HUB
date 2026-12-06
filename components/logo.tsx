/* eslint-disable @next/next/no-img-element */
import { cx } from "./ui";

/** Logo officiel Alterinno (proportions d'origine : 1503 × 525). */
export function Logo({ height = 28, className }: { height?: number; className?: string }) {
  return (
    <img
      src="/brand/alterinno-logo.png"
      alt="Alterinno"
      width={Math.round((height * 1503) / 525)}
      height={height}
      className={cx("block select-none", className)}
      draggable={false}
    />
  );
}

export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return <img src="/brand/alterinno-mark.png" alt="" aria-hidden width={size} height={size} className={cx("block select-none", className)} draggable={false} />;
}
