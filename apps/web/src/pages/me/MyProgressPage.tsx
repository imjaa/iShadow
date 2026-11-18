import type { Scene } from "@shadowspeak/shared";
import { Clock, Flame, Trophy, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { AppHeader } from "@/components/auth/UserMenu";
import { ErrorState } from "@/components/ErrorState";
import { Logo } from "@/components/Logo";
import { PageMeta } from "@/components/PageMeta";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";

export function MyProgressPage() {
  const data = useAsync(async (signal) => {
    const [stats, progress, scenes] = await Promise.all([api.stats(signal), api.listProgress(signal), api.listScenes(signal)]);
    return { stats, progress, scenes: new Map<string, Scene>(scenes.map((s) => [s.id, s])) };
  }, []);

  return (
    <div className="min-h-dvh pb-20">
      <PageMeta title="My progress · ShadowSpeak" />
      <AppHeader>
        <Logo />
      </AppHeader>
      <main className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
        <h1 className="font-display text-5xl tracking-display text-steel-50">My progress</h1>
        {data.status === "loading" && <div className="mt-8 h-40 animate-pulse rounded-2xl bg-night" />}
        {data.status === "error" && <ErrorState error={data.error} onRetry={data.reload} />}
        {data.status === "success" && (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat icon={<Flame />} label="Current streak" value={`${data.data.stats.currentStreak} ${data.data.stats.currentStreak === 1 ? "day" : "days"}`} />
              <Stat icon={<Zap />} label="Longest streak" value={`${data.data.stats.longestStreak} days`} />
              <Stat icon={<Clock />} label="Time practiced" value={formatMinutes(data.data.stats.totalMinutes)} />
              <Stat icon={<Trophy />} label="Scenes completed" value={String(data.data.stats.scenesCompleted)} />
            </div>

            <section className="glass-card mt-6 rounded-2xl p-5 sm:p-7">
              <h2 className="text-lg font-semibold text-steel-50">Last 30 days</h2>
              <Days days={data.data.stats.days} />
            </section>

            <section className="mt-6">
              <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-steel-500">Scenes you've practiced</h2>
              {data.data.progress.length === 0 ? (
                <p className="text-steel-400">
                  Nothing yet.{" "}
                  <Link to="/scenes" className="text-ember-400 hover:text-ember-300">
                    Pick a scene
                  </Link>{" "}
                  and start shadowing.
                </p>
              ) : (
                <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-xl bg-night ring-1 ring-white/[0.06]">
                  {data.data.progress.map((p) => {
                    const scene = data.data.scenes.get(p.sceneId);
                    if (!scene) return null;
                    return (
                      <li key={p.sceneId}>
                        <Link to={`/scene/${scene.slug}`} className="flex items-center gap-4 p-3 transition-colors hover:bg-white/[0.03]">
                          <img src={scene.posterUrl} alt="" className="aspect-video w-28 shrink-0 rounded-md object-cover" loading="lazy" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-steel-100">{scene.title}</p>
                            <p className="text-xs text-steel-500">
                              {p.completedLines.length} lines practiced · {p.timesCompleted}× completed
                              {p.lastPracticedAt ? ` · last ${new Date(p.lastPracticedAt).toLocaleDateString()}` : ""}
                            </p>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function formatMinutes(m: number) {
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="glass-card flex items-center gap-4 rounded-2xl p-5">
      <span className="grid size-11 place-items-center rounded-full bg-ember-500/15 text-ember-400 [&_svg]:size-5">{icon}</span>
      <div>
        <p className="text-xs text-steel-500">{label}</p>
        <p className="text-xl font-semibold text-steel-50">{value}</p>
      </div>
    </div>
  );
}

function Days({ days }: { days: { date: string; minutes: number }[] }) {
  const max = Math.max(10, ...days.map((d) => d.minutes));
  return (
    <div className="mt-5 flex h-32 items-end gap-1" role="img" aria-label="Minutes practiced per day over the last 30 days">
      {days.map((d) => (
        <div key={d.date} className="group relative flex h-full flex-1 items-end">
          <div
            className={d.minutes ? "w-full rounded-sm bg-ember-500/80 group-hover:bg-ember-400" : "h-1 w-full rounded-sm bg-white/[0.06]"}
            style={d.minutes ? { height: `${Math.max(6, (d.minutes / max) * 100)}%` } : undefined}
          />
          <span className="glass pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] text-steel-200 group-hover:block">
            {d.date.slice(5)} · {d.minutes} min
          </span>
        </div>
      ))}
    </div>
  );
}
