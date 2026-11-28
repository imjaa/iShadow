import type { PrismaClient, SceneProgress } from "@ishadow/db";
import type { PracticeSessionSchema, SceneProgressDto, StatsDto, UpdateProgressSchema } from "@ishadow/shared/api";
import type { z } from "zod";
import type { ScenesService } from "../scenes/scenes.service";
import { addDays, computeStreaks, dateToDay, dayToDate, localDay, mergeLines, sessionMinutes } from "./streak";

const toDto = (sceneId: string, p: SceneProgress | null): SceneProgressDto => ({
  sceneId,
  completedLines: p?.completedLines ?? [],
  bestStreak: p?.bestStreak ?? 0,
  timesCompleted: p?.timesCompleted ?? 0,
  lastPracticedAt: p?.lastPracticedAt.toISOString() ?? null,
});

export class ProgressService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly scenes: ScenesService,
  ) {}

  /** Logs a practice session, merges its lines into the scene progress, and credits the day's streak. */
  async recordSession(userId: string, input: z.output<typeof PracticeSessionSchema>) {
    await this.scenes.requirePublished(input.sceneId);
    const startedAt = new Date(input.startedAt);
    const day = dayToDate(localDay(startedAt, input.tzOffsetMin));
    const minutes = sessionMinutes(input.durationSec);

    return this.prisma.$transaction(async (tx) => {
      const session = await tx.practiceSession.create({
        data: {
          userId,
          sceneId: input.sceneId,
          startedAt,
          durationSec: input.durationSec,
          linesPracticed: input.linesPracticed,
          loopsCount: input.loopsCount,
          playbackRate: input.playbackRate,
        },
      });
      const existing = await tx.sceneProgress.findUnique({ where: { userId_sceneId: { userId, sceneId: input.sceneId } } });
      const progress = await tx.sceneProgress.upsert({
        where: { userId_sceneId: { userId, sceneId: input.sceneId } },
        create: { userId, sceneId: input.sceneId, completedLines: mergeLines([], input.practicedLines), lastPracticedAt: new Date() },
        update: { completedLines: mergeLines(existing?.completedLines ?? [], input.practicedLines), lastPracticedAt: new Date() },
      });
      await tx.dailyStreak.upsert({
        where: { userId_date: { userId, date: day } },
        create: { userId, date: day, minutesPracticed: minutes },
        update: { minutesPracticed: { increment: minutes } },
      });
      return { id: session.id, progress: toDto(input.sceneId, progress) };
    });
  }

  async get(userId: string, sceneId: string): Promise<SceneProgressDto> {
    const p = await this.prisma.sceneProgress.findUnique({ where: { userId_sceneId: { userId, sceneId } } });
    return toDto(sceneId, p);
  }

  async list(userId: string): Promise<SceneProgressDto[]> {
    const rows = await this.prisma.sceneProgress.findMany({ where: { userId }, orderBy: { lastPracticedAt: "desc" } });
    return rows.map((p) => toDto(p.sceneId, p));
  }

  async update(userId: string, sceneId: string, input: z.output<typeof UpdateProgressSchema>): Promise<SceneProgressDto> {
    await this.scenes.requirePublished(sceneId);
    const existing = await this.prisma.sceneProgress.findUnique({ where: { userId_sceneId: { userId, sceneId } } });
    const data = {
      completedLines: input.completedLines ? mergeLines([], input.completedLines) : (existing?.completedLines ?? []),
      bestStreak: Math.max(existing?.bestStreak ?? 0, input.bestStreak ?? 0),
      timesCompleted: (existing?.timesCompleted ?? 0) + (input.completed ? 1 : 0),
      lastPracticedAt: new Date(),
    };
    const p = await this.prisma.sceneProgress.upsert({
      where: { userId_sceneId: { userId, sceneId } },
      create: { userId, sceneId, ...data },
      update: data,
    });
    return toDto(sceneId, p);
  }

  async stats(userId: string, tzOffsetMin: number, now = new Date()): Promise<StatsDto> {
    const [days, minutes, scenesCompleted, sessionsCount] = await Promise.all([
      this.prisma.dailyStreak.findMany({ where: { userId, minutesPracticed: { gt: 0 } }, select: { date: true, minutesPracticed: true } }),
      this.prisma.dailyStreak.aggregate({ where: { userId }, _sum: { minutesPracticed: true } }),
      this.prisma.sceneProgress.count({ where: { userId, timesCompleted: { gt: 0 } } }),
      this.prisma.practiceSession.count({ where: { userId } }),
    ]);
    const today = localDay(now, tzOffsetMin);
    const byDay = new Map(days.map((d) => [dateToDay(d.date), d.minutesPracticed]));
    const { current, longest } = computeStreaks(byDay.keys(), today);
    return {
      currentStreak: current,
      longestStreak: longest,
      totalMinutes: minutes._sum.minutesPracticed ?? 0,
      scenesCompleted,
      sessionsCount,
      days: Array.from({ length: 30 }, (_, i) => {
        const date = addDays(today, i - 29);
        return { date, minutes: byDay.get(date) ?? 0 };
      }),
      activeDays: [...byDay].map(([date, minutes]) => ({ date, minutes })).sort((a, b) => a.date.localeCompare(b.date)),
    };
  }

  /**
   * A guest (anonymous user) just signed up or signed in: move their practice data
   * to the real account. Runs before Better Auth deletes the guest user.
   */
  async mergeGuest(guestUserId: string, userId: string) {
    if (guestUserId === userId) return;
    await this.prisma.$transaction(async (tx) => {
      await tx.practiceSession.updateMany({ where: { userId: guestUserId }, data: { userId } });

      for (const g of await tx.sceneProgress.findMany({ where: { userId: guestUserId } })) {
        const mine = await tx.sceneProgress.findUnique({ where: { userId_sceneId: { userId, sceneId: g.sceneId } } });
        if (!mine) {
          await tx.sceneProgress.update({ where: { id: g.id }, data: { userId } });
          continue;
        }
        await tx.sceneProgress.update({
          where: { id: mine.id },
          data: {
            completedLines: mergeLines(mine.completedLines, g.completedLines),
            bestStreak: Math.max(mine.bestStreak, g.bestStreak),
            timesCompleted: mine.timesCompleted + g.timesCompleted,
            lastPracticedAt: mine.lastPracticedAt > g.lastPracticedAt ? mine.lastPracticedAt : g.lastPracticedAt,
          },
        });
        await tx.sceneProgress.delete({ where: { id: g.id } });
      }

      for (const g of await tx.dailyStreak.findMany({ where: { userId: guestUserId } })) {
        await tx.dailyStreak.upsert({
          where: { userId_date: { userId, date: g.date } },
          create: { userId, date: g.date, minutesPracticed: g.minutesPracticed },
          update: { minutesPracticed: { increment: g.minutesPracticed } },
        });
      }
      await tx.dailyStreak.deleteMany({ where: { userId: guestUserId } });

      for (const f of await tx.favorite.findMany({ where: { userId: guestUserId } })) {
        await tx.favorite.upsert({ where: { userId_sceneId: { userId, sceneId: f.sceneId } }, create: { userId, sceneId: f.sceneId }, update: {} });
      }
      await tx.favorite.deleteMany({ where: { userId: guestUserId } });
    });
  }
}
