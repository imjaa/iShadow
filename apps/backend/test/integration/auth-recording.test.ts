import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { client, makeApp, resetDb, seedScene, testPrisma, verifyPath } from "./helpers";

beforeEach(resetDb);
afterAll(() => testPrisma().$disconnect());

describe("sign-up → verify → sign-in → create recording", () => {
  it("runs the whole flow", async () => {
    const { app, mailer, storage, ctx } = makeApp();
    const scene = await seedScene();
    const u = client(app);

    // sign up (signed in right away, unverified)
    const signUp = await u.post("/api/auth/sign-up/email", { email: "ada@example.com", password: "correct-horse-1", name: "Ada" });
    expect(signUp.status).toBe(200);
    let me = await u.get("/api/me");
    expect(me.body).toMatchObject({ email: "ada@example.com", emailVerified: false, role: "user", onboardingCompleted: false });

    // uploads need a verified email
    const blocked = await u.post("/api/recordings", { sceneId: scene.id, mimeType: "video/webm", sizeBytes: 1000, durationSec: 4, layout: "split" });
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe("EMAIL_NOT_VERIFIED");

    // verification email → link → verified
    const mail = mailer.last("ada@example.com");
    expect(mail?.subject).toContain("Confirm your email");
    expect(mail?.text).toContain("verify-email");
    const verify = await u.get(verifyPath(mailer, "ada@example.com"));
    expect([200, 302]).toContain(verify.status);
    me = await u.get("/api/me");
    expect(me.body.emailVerified).toBe(true);

    // sign out, sign back in
    await u.post("/api/auth/sign-out");
    expect((await u.get("/api/me")).status).toBe(401);
    const wrong = await u.post("/api/auth/sign-in/email", { email: "ada@example.com", password: "nope-nope-nope" });
    expect(wrong.status).toBe(401);
    const signIn = await u.post("/api/auth/sign-in/email", { email: "ada@example.com", password: "correct-horse-1" });
    expect(signIn.status).toBe(200);

    // create recording → presigned upload
    const created = await u.post("/api/recordings", { sceneId: scene.id, mimeType: "video/webm;codecs=vp9,opus", sizeBytes: 2048, durationSec: 4.2, layout: "split" });
    expect(created.status).toBe(201);
    expect(created.body.recording).toMatchObject({ status: "uploading", mimeType: "video/webm", layout: "split" });
    const { key, maxBytes } = created.body.upload;
    expect(key).toMatch(new RegExp(`^recordings/${me.body.id}/`));
    expect(maxBytes).toBe(5 * 1024 * 1024);

    // completing before the upload exists fails
    const early = await u.post(`/api/recordings/${created.body.recording.id}/complete`);
    expect(early.status).toBe(409);

    // "browser uploads" → complete → processed → ready
    storage.put(key, Buffer.alloc(2048, 1), "video/webm");
    const done = await u.post(`/api/recordings/${created.body.recording.id}/complete`);
    expect(done.status).toBe(200);
    expect(done.body.status).toBe("processing");
    await ctx.recordings.onIdle();
    const got = await u.get(`/api/recordings/${created.body.recording.id}`);
    expect(got.body.status).toBe("ready");

    const list = await u.get("/api/recordings");
    expect(list.body).toHaveLength(1);
    const dl = await u.get(`/api/recordings/${created.body.recording.id}/download`);
    expect(dl.status).toBe(200);
    expect(dl.body.url).toContain(key);
  });
});

describe("ownership", () => {
  it("other users can't see, download or delete someone's recording", async () => {
    const { app, mailer, storage, ctx } = makeApp();
    const scene = await seedScene();
    const owner = client(app);
    await owner.post("/api/auth/sign-up/email", { email: "owner@example.com", password: "correct-horse-1", name: "Owner" });
    await owner.get(verifyPath(mailer, "owner@example.com"));
    const created = await owner.post("/api/recordings", { sceneId: scene.id, mimeType: "video/webm", sizeBytes: 100, durationSec: 1, layout: "pip" });
    storage.put(created.body.upload.key, Buffer.alloc(100), "video/webm");
    await owner.post(`/api/recordings/${created.body.recording.id}/complete`);
    await ctx.recordings.onIdle();

    const other = client(app);
    await other.post("/api/auth/sign-up/email", { email: "other@example.com", password: "correct-horse-2", name: "Other" });
    const id = created.body.recording.id;
    expect((await other.get(`/api/recordings/${id}`)).status).toBe(404);
    expect((await other.get(`/api/recordings/${id}/download`)).status).toBe(404);
    expect((await other.delete(`/api/recordings/${id}`)).status).toBe(404);
    expect((await other.get("/api/recordings")).body).toEqual([]);
    expect((await owner.get(`/api/recordings/${id}`)).status).toBe(200);
  });

  it("rejects uploads over the size limit and non-media types", async () => {
    const { app, mailer } = makeApp();
    const scene = await seedScene();
    const u = client(app);
    await u.post("/api/auth/sign-up/email", { email: "s@example.com", password: "correct-horse-1", name: "S" });
    await u.get(verifyPath(mailer, "s@example.com"));
    expect((await u.post("/api/recordings", { sceneId: scene.id, mimeType: "video/webm", sizeBytes: 6 * 1024 * 1024, durationSec: 1, layout: "pip" })).status).toBe(413);
    expect((await u.post("/api/recordings", { sceneId: scene.id, mimeType: "text/html", sizeBytes: 10, durationSec: 1, layout: "pip" })).status).toBe(415);
    expect((await u.post("/api/recordings", { sceneId: scene.id, mimeType: "video/webm" })).body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("guest mode", () => {
  it("merges guest practice into the account on sign-up", async () => {
    const { app } = makeApp();
    const scene = await seedScene();
    const u = client(app);
    expect((await u.post("/api/auth/sign-in/anonymous")).status).toBe(200);
    const guestId = (await u.get("/api/me")).body.id;

    await u.post("/api/progress/sessions", { sceneId: scene.id, startedAt: new Date().toISOString(), durationSec: 120, practicedLines: [0, 2] });
    expect((await u.put(`/api/favorites/${scene.id}`)).status).toBe(403); // favorites need an account

    await u.post("/api/auth/sign-up/email", { email: "guest@example.com", password: "correct-horse-1", name: "Guest" });
    const me = (await u.get("/api/me")).body;
    expect(me.isAnonymous).toBe(false);
    expect(me.id).not.toBe(guestId);

    const progress = await u.get(`/api/progress/scenes/${scene.id}`);
    expect(progress.body.completedLines).toEqual([0, 2]);
    const stats = await u.get("/api/me/stats");
    expect(stats.body).toMatchObject({ totalMinutes: 2, sessionsCount: 1, currentStreak: 1 });
    expect(await testPrisma().user.findUnique({ where: { id: guestId } })).toBeNull(); // guest row removed
  });
});

describe("account", () => {
  it("onboarding enforces unique usernames", async () => {
    const { app } = makeApp();
    const a = client(app);
    const b = client(app);
    await a.post("/api/auth/sign-up/email", { email: "a@example.com", password: "correct-horse-1", name: "A" });
    await b.post("/api/auth/sign-up/email", { email: "b@example.com", password: "correct-horse-1", name: "B" });
    expect((await a.post("/api/me/onboarding", { username: "Shadow_Fan", nativeLanguage: "Amharic", englishLevel: "B1" })).body.username).toBe("shadow_fan");
    const taken = await b.post("/api/me/onboarding", { username: "shadow_fan", nativeLanguage: "French", englishLevel: "A2" });
    expect(taken.status).toBe(409);
    expect(taken.body.error.code).toBe("USERNAME_TAKEN");
  });

  it("sign out of all devices revokes every session", async () => {
    const { app } = makeApp();
    const laptop = client(app);
    const phone = client(app);
    await laptop.post("/api/auth/sign-up/email", { email: "d@example.com", password: "correct-horse-1", name: "D" });
    await phone.post("/api/auth/sign-in/email", { email: "d@example.com", password: "correct-horse-1" });
    expect((await phone.get("/api/me")).status).toBe(200);
    await laptop.post("/api/auth/revoke-sessions");
    expect((await laptop.get("/api/me")).status).toBe(401);
    expect((await phone.get("/api/me")).status).toBe(401);
  });

  it("deleting the account removes the user's data and files", async () => {
    const { app, mailer, storage, ctx } = makeApp();
    const scene = await seedScene();
    const u = client(app);
    await u.post("/api/auth/sign-up/email", { email: "del@example.com", password: "correct-horse-1", name: "Del" });
    await u.get(verifyPath(mailer, "del@example.com"));
    const id = (await u.get("/api/me")).body.id;
    const created = await u.post("/api/recordings", { sceneId: scene.id, mimeType: "video/webm", sizeBytes: 10, durationSec: 1, layout: "pip" });
    storage.put(created.body.upload.key, Buffer.alloc(10), "video/webm");
    storage.put(`avatars/${id}/me.png`, Buffer.alloc(10), "image/png");
    await u.post(`/api/recordings/${created.body.recording.id}/complete`);
    await ctx.recordings.onIdle();

    expect((await u.delete("/api/me")).status).toBe(204);
    expect([...storage.objects.keys()].filter((k) => k.includes(id))).toEqual([]);
    expect(await testPrisma().recording.count()).toBe(0);
    expect(await testPrisma().user.findUnique({ where: { id } })).toBeNull();
    expect((await u.get("/api/me")).status).toBe(401);
  });
});

describe("admin", () => {
  it("only admins can manage scenes; drafts stay hidden", async () => {
    const { app } = makeApp();
    const u = client(app);
    await u.post("/api/auth/sign-up/email", { email: "boss@example.com", password: "correct-horse-1", name: "Boss" });
    const draft = { slug: "new-scene", title: "New", character: "C", show: "S", difficulty: "beginner", durationSec: 10, subtitlesKey: "scenes/new-scene/subtitles.vtt" };
    expect((await u.post("/api/admin/scenes", draft)).status).toBe(403);

    await testPrisma().user.update({ where: { email: "boss@example.com" }, data: { role: "admin" } });
    const created = await u.post("/api/admin/scenes", draft);
    expect(created.status).toBe(201);
    expect((await u.get("/api/scenes/new-scene")).status).toBe(404); // draft
    expect((await u.patch(`/api/admin/scenes/${created.body.id}`, { isPublished: true })).status).toBe(400); // no video yet
    expect((await u.patch(`/api/admin/scenes/${created.body.id}`, { videoUrl: "https://youtu.be/abcdefghijk", isPublished: true })).status).toBe(200);
    expect((await u.get("/api/scenes/new-scene")).status).toBe(200);
    const bad = await u.patch(`/api/admin/scenes/${created.body.id}`, { posterKey: "recordings/someone/x.png" });
    expect(bad.status).toBe(400); // keys must stay under scenes/<slug>/
  });
});

describe("rate limiting", () => {
  it("limits sign-in attempts", async () => {
    const { app } = makeApp({ RATE_LIMIT_ENABLED: "true" });
    const u = client(app);
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) {
      const r = await u.post("/api/auth/sign-in/email", { email: "nobody@example.com", password: "wrong-password" }).set("X-Forwarded-For", "203.0.113.7");
      statuses.push(r.status);
    }
    expect(statuses.slice(0, 5).every((s) => s === 401)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
  });
});
