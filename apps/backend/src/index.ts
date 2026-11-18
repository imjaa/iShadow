import { createApp } from "./app";
import { loadConfig } from "./config";
import { createContext } from "./context";
import { isFfmpegAvailable } from "./modules/recordings/ffmpeg";

const config = loadConfig(); // exits with a readable error if the env is invalid
const ctx = createContext(config);
const app = createApp(ctx);

const interrupted = await ctx.recordings.failInterrupted();
if (interrupted) console.warn(`[backend] marked ${interrupted} interrupted recording(s) as FAILED`);

const server = app.listen(config.PORT, async () => {
  console.log(`[backend] listening on :${config.PORT} · auth at ${config.authUrl}/api/auth · web ${config.webUrl}`);
  if (!config.google) console.log("[backend] Google sign-in disabled (set GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)");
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
