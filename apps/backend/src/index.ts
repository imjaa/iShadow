import { createApp } from "./app";
import { config } from "./config";
import { isFfmpegAvailable } from "./modules/recordings/ffmpeg";

const app = createApp(config);

const server = app.listen(config.PORT, async () => {
  console.log(`[backend] listening on ${config.publicBaseUrl}`);
  console.log(`[backend] CORS origins: ${config.CORS_ORIGINS.join(", ")}`);
  if (!(await isFfmpegAvailable(config.FFMPEG_PATH))) {
    console.warn("[backend] ffmpeg not found: POST /recordings/convert will return 503 (web falls back to ffmpeg.wasm)");
  }
});

const shutdown = () => server.close(() => process.exit(0));
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
