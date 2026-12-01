import { createApp } from "./app";
import { loadConfig } from "./config";
import { createContext } from "./context";
import { isFfmpegAvailable } from "./modules/recordings/ffmpeg";

const config = loadConfig(); // exits with a readable error if the env is invalid
const ctx = createContext(config);
const app = createApp(ctx);

async function startLocalServer() {
  const interrupted = await ctx.recordings.failInterrupted();
  if (interrupted) console.warn(`[backend] marked ${interrupted} interrupted recording(s) as FAILED`);

  const server = app.listen(config.PORT, async () => {
    console.log(`[backend] listening on :${config.PORT} · auth at ${config.authUrl}/api/auth · web ${config.webUrl}`);
    if (!config.google) {
      const msg = "Google sign-in is not configured (set GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)";
      if (config.EMAIL_PASSWORD_AUTH) console.log(`[backend] ${msg}`);
      else console.warn(`[backend] ⚠ ${msg}. Email + password is off (EMAIL_PASSWORD_AUTH=false), so nobody can sign in yet.`);
    }
    if (!(await isFfmpegAvailable(config.FFMPEG_PATH))) {
      console.warn("[backend] ffmpeg not found: recordings are kept as uploaded (no MP4 conversion)");
    }
  });

  let closing = false;
  const shutdown = () => {
    if (closing) return;
    closing = true;
    server.close(async () => {
      await ctx.recordings.onIdle(); // let running conversions finish
      await ctx.prisma.$disconnect();
      process.exit(0);
    });
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

if (!process.env.VERCEL) {
  void startLocalServer();
}

export default app;
