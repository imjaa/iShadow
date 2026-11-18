import { motion } from "framer-motion";
import { useScenes } from "@/hooks/useScene";
import { ErrorState } from "@/components/ErrorState";
import { Logo } from "@/components/Logo";
import { UserMenu } from "@/components/auth/UserMenu";
import { PageMeta } from "@/components/PageMeta";
import { SceneCard } from "@/components/SceneCard";

export function ScenesPage() {
  const scenes = useScenes();

  return (
    <div className="mx-auto min-h-dvh max-w-6xl px-4 pb-16 sm:px-6">
      <PageMeta title="Scenes · ShadowSpeak" description="Pick a movie scene to shadow." />
      <header className="flex h-16 items-center justify-between">
        <Logo />
        <UserMenu />
      </header>

      <section className="relative py-10 sm:py-16">
        <div className="pointer-events-none absolute -left-20 -top-10 size-72 rounded-full bg-ember-500/10 blur-[100px]" />
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="relative font-display text-5xl leading-[0.95] tracking-display text-steel-50 sm:text-6xl"
        >
          Speak like
          <br />
          the <span className="text-ember-500">screen</span>.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.6 }}
          className="relative mt-4 max-w-md text-steel-400"
        >
          Pick a scene. Shadow every word in sync. Record your duet and share it.
        </motion.p>
      </section>

      <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-wide text-steel-500">Scenes</h2>
      {scenes.status === "loading" && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="aspect-[4/3] animate-pulse rounded-xl bg-night" />
          ))}
        </div>
      )}
      {scenes.status === "error" && <ErrorState error={scenes.error} onRetry={scenes.reload} />}
      {scenes.status === "success" && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {scenes.data.map((s, i) => (
            <SceneCard key={s.id} scene={s} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
