import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { Artwork } from "@/components/landing/Artwork";
import { Logo } from "@/components/Logo";
import { PageMeta } from "@/components/PageMeta";

/** Auth screens: a blurred scene still behind a glass card, in the app's dark Norse look. */
export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <PageMeta title={`${title} · iShadow`} />
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <Artwork name="ishadow-castle-background" priority className="absolute inset-0 size-full scale-110 opacity-70 blur-md" position="55% 40%" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,theme(colors.void/55%)_0%,theme(colors.void/85%)_60%,theme(colors.void)_100%)]" />
      </div>

      <header className="relative mx-auto flex h-20 w-full max-w-page items-center px-5 sm:px-8">
        <Logo className="text-3xl" />
      </header>

      <main className="relative flex flex-1 items-start justify-center px-4 pb-16 pt-4 sm:items-center sm:pt-0">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="glass-card w-full max-w-[420px] rounded-2xl border-white/[0.09] p-6 sm:p-8"
        >
          <h1 className="font-display text-4xl leading-none tracking-display text-steel-50">{title}</h1>
          {subtitle && <p className="mt-2 text-sm leading-relaxed text-steel-400">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </motion.div>
      </main>

      {footer && <footer className="relative pb-10 text-center text-sm text-steel-400">{footer}</footer>}
    </div>
  );
}
