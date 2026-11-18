import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { HttpError } from "../../lib/http-error";
import { convertToMp4, isFfmpegAvailable } from "./ffmpeg";

interface Options {
  ffmpegPath: string;
  maxUploadMb: number;
  /** Max conversions running at once; extra requests get 429. */
  maxConcurrent?: number;
}

export function convertRouter({ ffmpegPath, maxUploadMb, maxConcurrent = 2 }: Options): Router {
  const router = Router();
  const tmpDir = path.join(os.tmpdir(), "shadowspeak");
  mkdirSync(tmpDir, { recursive: true });
  let running = 0;

  const upload = multer({
    storage: multer.diskStorage({
      destination: tmpDir,
      filename: (_req, _file, cb) => cb(null, `${randomUUID()}.webm`),
    }),
    limits: { fileSize: maxUploadMb * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
      const ok = /^(video|audio)\/(webm|x-matroska|mp4|quicktime)/.test(file.mimetype) || file.mimetype === "application/octet-stream";
      if (ok) cb(null, true);
      else cb(new HttpError(415, "UNSUPPORTED_MEDIA", `Unsupported upload type ${file.mimetype}`));
    },
  });

  /** Lets clients decide up front between server conversion and ffmpeg.wasm. */
  router.get("/capabilities", async (_req, res) => {
    res.json({ convert: await isFfmpegAvailable(ffmpegPath), maxUploadMb });
  });

  router.post(
    "/convert",
    async (_req, _res, next) => {
      // Check before accepting a large upload.
      if (!(await isFfmpegAvailable(ffmpegPath))) {
        throw new HttpError(503, "FFMPEG_UNAVAILABLE", "ffmpeg is not installed on the server");
      }
      if (running >= maxConcurrent) throw new HttpError(429, "BUSY", "Too many conversions in progress, retry shortly");
      next();
    },
    upload.single("file"),
    async (req, res) => {
      if (!req.file) throw new HttpError(400, "NO_FILE", 'Send the recording as multipart field "file"');
      const input = req.file.path;
      const output = input.replace(/\.webm$/, ".mp4");
      const cleanup = () => Promise.all([rm(input, { force: true }), rm(output, { force: true })]);

      running++;
      try {
        await convertToMp4({ ffmpegPath, input, output });
      } catch (err) {
        await cleanup();
        throw new HttpError(500, "CONVERT_FAILED", err instanceof Error ? err.message : "Conversion failed");
      } finally {
        running--;
      }

      const name = (typeof req.body?.filename === "string" ? req.body.filename : "shadowspeak").replace(/[^\w.-]+/g, "_");
      res.download(output, `${name.replace(/\.\w+$/, "")}.mp4`, { headers: { "Content-Type": "video/mp4" } }, () => {
        void cleanup();
      });
    },
  );

  return router;
}
