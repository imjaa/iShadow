import { zodResolver } from "@hookform/resolvers/zod";
import { type AdminSceneDto, DIFFICULTIES, SCENE_MEDIA, SCENE_SLUG_RE } from "@ishadow/shared/api";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { AppHeader } from "@/components/shell/AppHeader";
import { ErrorState } from "@/components/ErrorState";
import { PageMeta } from "@/components/PageMeta";
import { Button } from "@/components/ui/button";
import { FormAlert, SelectMenu, TextField } from "@/components/ui/form";
import { useAsync } from "@/hooks/useAsync";
import { api, errorMessage } from "@/lib/api";
import { uploadToStorage } from "@/lib/upload";
import { cn } from "@/lib/utils";

export function AdminScenesPage() {
  const scenes = useAsync((signal) => api.admin.scenes(signal), []);
  const [editing, setEditing] = useState<AdminSceneDto | "new" | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusy(id);
    setError(null);
    try {
      await fn();
      scenes.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="min-h-dvh pb-20">
      <PageMeta title="Manage scenes · iShadow" />
      <AppHeader crumbs={[{ label: "Manage scenes" }]} />
      <main className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-5xl tracking-display text-steel-50">Scenes</h1>
            <p className="mt-1 text-steel-400">Only published scenes are visible to users.</p>
          </div>
          <Button onClick={() => setEditing("new")}>
            <Plus /> New scene
          </Button>
        </div>
        {error && (
          <div className="mt-4">
            <FormAlert>{error}</FormAlert>
          </div>
        )}
        <div className="mt-6">
          {scenes.status === "loading" && <div className="h-48 animate-pulse rounded-xl bg-night" />}
          {scenes.status === "error" && <ErrorState error={scenes.error} onRetry={scenes.reload} />}
          {scenes.status === "success" && (
            <div className="overflow-x-auto rounded-xl ring-1 ring-white/[0.06]">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-night text-xs uppercase tracking-wide text-steel-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Scene</th>
                    <th className="px-4 py-3 font-semibold">Difficulty</th>
                    <th className="px-4 py-3 font-semibold">Video</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {scenes.data.map((s) => (
                    <tr key={s.id} className="bg-void/40">
                      <td className="px-4 py-3">
                        <p className="font-medium text-steel-100">{s.title}</p>
                        <p className="text-xs text-steel-400">
                          {s.show} · {s.character} · <span className="font-mono">{s.slug}</span>
                        </p>
                      </td>
                      <td className="px-4 py-3 capitalize text-steel-300">{s.difficulty}</td>
                      <td className="px-4 py-3 text-steel-400">{s.videoUrl ? "YouTube / URL" : "Uploaded file"}</td>
                      <td className="px-4 py-3">
                        <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", s.isPublished ? "bg-emerald-500/15 text-emerald-400" : "bg-white/10 text-steel-300")}>
                          {s.isPublished ? "Published" : "Draft"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            title={s.isPublished ? "Unpublish" : "Publish"}
                            aria-label={`${s.isPublished ? "Unpublish" : "Publish"} ${s.title}`}
                            disabled={busy !== null}
                            onClick={() => void act(s.id, () => api.admin.updateScene(s.id, { isPublished: !s.isPublished }))}
                          >
                            {busy === s.id ? <Loader2 className="animate-spin" /> : s.isPublished ? <EyeOff /> : <Eye />}
                          </Button>
                          <Button size="icon-sm" variant="ghost" title="Edit" aria-label={`Edit ${s.title}`} onClick={() => setEditing(s)}>
                            <Pencil />
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            className="hover:text-blood"
                            title="Delete"
                            aria-label={`Delete ${s.title}`}
                            disabled={busy !== null}
                            onClick={() => {
                              if (window.prompt(`Type the slug "${s.slug}" to delete this scene and its media`) === s.slug) void act(s.id, () => api.admin.deleteScene(s.id));
                            }}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <AnimatePresence>
        {editing && (
          <SceneEditor
            scene={editing === "new" ? null : editing}
            onClose={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              scenes.reload();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

const EditorSchema = z.object({
  slug: z.string().regex(SCENE_SLUG_RE, "lowercase-with-dashes"),
  title: z.string().trim().min(1, "Required"),
  character: z.string().trim().min(1, "Required"),
  show: z.string().trim().min(1, "Required"),
  difficulty: z.enum(DIFFICULTIES),
  durationSec: z.coerce.number<string>().positive("Seconds, > 0"),
  videoUrl: z.union([z.literal(""), z.url("Must be a URL")]),
  posterUrl: z.union([z.literal(""), z.url("Must be a URL")]),
  tags: z.string(),
  isPublished: z.boolean(),
});
type EditorValues = z.input<typeof EditorSchema>;
type MediaKind = keyof typeof SCENE_MEDIA;

function SceneEditor({ scene, onClose, onSaved }: { scene: AdminSceneDto | null; onClose: () => void; onSaved: () => void }) {
  const [files, setFiles] = useState<Partial<Record<MediaKind, File>>>({});
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EditorValues, unknown, z.output<typeof EditorSchema>>({
    resolver: zodResolver(EditorSchema),
    defaultValues: {
      slug: scene?.slug ?? "",
      title: scene?.title ?? "",
      character: scene?.character ?? "",
      show: scene?.show ?? "",
      difficulty: scene?.difficulty ?? "intermediate",
      durationSec: String(scene?.durationSec ?? ""),
      videoUrl: scene?.videoUrl ?? "",
      posterUrl: scene?.posterUrl ?? "",
      tags: scene?.tags.join(", ") ?? "",
      isPublished: scene?.isPublished ?? false,
    },
  });

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    if (!scene && !files.subtitles) return setError("Add a subtitles file (.vtt or .srt).");
    if (!v.videoUrl && !files.video && !scene?.videoKey) return setError("Add a YouTube link or upload a video file.");
    try {
      const base = {
        title: v.title,
        character: v.character,
        show: v.show,
        difficulty: v.difficulty,
        durationSec: v.durationSec,
        // When switching to an uploaded video, the link is cleared in step 3 together with the new key.
        ...(v.videoUrl || !files.video ? { videoUrl: v.videoUrl || null } : {}),
        posterUrl: v.posterUrl || null,
        tags: v.tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
      };
      // 1. Create as a draft (media keys are filled in after the uploads) or update the text fields.
      const saved = scene
        ? await api.admin.updateScene(scene.id, base)
        : await api.admin.createScene({ ...base, slug: v.slug, subtitlesKey: `scenes/${v.slug}/subtitles.vtt`, isPublished: false });
      // 2. Upload new media straight to storage, then point the scene at it.
      const keys: { videoKey?: string; posterKey?: string; subtitlesKey?: string } = {};
      for (const kind of ["subtitles", "poster", "video"] as const) {
        const file = files[kind];
        if (!file) continue;
        const type = file.type || (file.name.endsWith(".vtt") ? "text/vtt" : file.name.endsWith(".srt") ? "application/x-subrip" : "");
        setProgress(`Uploading ${kind}…`);
        const upload = await api.admin.mediaUpload(saved.id, { kind, contentType: type });
        await uploadToStorage(upload, new Blob([file], { type }), (r) => setProgress(`Uploading ${kind} ${Math.round(r * 100)}%`));
        keys[`${kind}Key`] = upload.key;
      }
      setProgress(null);
      // 3. Point the scene at the uploaded media (an uploaded video replaces the link) and publish if asked.
      await api.admin.updateScene(saved.id, { ...keys, ...(keys.videoKey && !v.videoUrl ? { videoUrl: null } : {}), isPublished: v.isPublished });
      onSaved();
    } catch (err) {
      setProgress(null);
      setError(errorMessage(err));
    }
  });

  const fileInput = (kind: MediaKind, label: string) => (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-steel-200">{label}</span>
      <input
        type="file"
        accept={SCENE_MEDIA[kind].types.join(",") + (kind === "subtitles" ? ",.vtt,.srt" : "")}
        onChange={(e) => setFiles((f) => ({ ...f, [kind]: e.target.files?.[0] }))}
        className="block w-full text-sm text-steel-400 file:mr-3 file:rounded-md file:border-0 file:bg-slate file:px-3 file:py-2 file:text-sm file:text-steel-100 hover:file:bg-rune"
      />
    </label>
  );

  return (
    <motion.div className="fixed inset-0 z-50 flex justify-end bg-void/70 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.aside
        role="dialog"
        aria-label={scene ? "Edit scene" : "New scene"}
        initial={{ x: 40, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 40, opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="h-full w-full max-w-xl overflow-y-auto border-l border-white/[0.08] bg-night p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-3xl tracking-display text-steel-50">{scene ? "Edit scene" : "New scene"}</h2>
          <Button size="icon-sm" variant="ghost" onClick={onClose} aria-label="Close">
            <X />
          </Button>
        </div>
        <form onSubmit={onSubmit} className="mt-6 grid gap-4 sm:grid-cols-2" noValidate>
          {error && (
            <div className="sm:col-span-2">
              <FormAlert>{error}</FormAlert>
            </div>
          )}
          <TextField className="sm:col-span-2" label="Title" error={errors.title?.message} {...register("title")} />
          <TextField label="Slug" disabled={!!scene} hint={scene ? "Can't change after creation" : "e.g. who-wants-to-be-king"} error={errors.slug?.message} {...register("slug")} />
          <Controller
            name="difficulty"
            control={control}
            render={({ field }) => (
              <SelectMenu
                label="Difficulty"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                name={field.name}
                options={DIFFICULTIES.map((d) => ({ value: d, label: d[0]!.toUpperCase() + d.slice(1) }))}
              />
            )}
          />
          <TextField label="Character" error={errors.character?.message} {...register("character")} />
          <TextField label="Show / film" error={errors.show?.message} {...register("show")} />
          <TextField label="Duration (seconds)" inputMode="decimal" error={errors.durationSec?.message} {...register("durationSec")} />
          <TextField label="Tags" hint="comma separated" {...register("tags")} />
          <TextField className="sm:col-span-2" label="YouTube link (or upload a video below)" error={errors.videoUrl?.message} {...register("videoUrl")} />
          <TextField className="sm:col-span-2" label="Poster URL (optional)" error={errors.posterUrl?.message} {...register("posterUrl")} />
          <div className="space-y-4 sm:col-span-2">
            {fileInput("subtitles", scene ? "Replace subtitles (.vtt / .srt)" : "Subtitles (.vtt / .srt)")}
            {fileInput("poster", "Poster image")}
            {fileInput("video", "Video file (MP4 / WebM)")}
          </div>
          <label className="flex items-center gap-2.5 text-sm text-steel-200 sm:col-span-2">
            <input type="checkbox" className="size-4 accent-ember-500" {...register("isPublished")} /> Published (visible to users)
          </label>
          <div className="flex items-center gap-3 sm:col-span-2">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />} {scene ? "Save changes" : "Create scene"}
            </Button>
            {progress && <span className="text-sm text-steel-400">{progress}</span>}
          </div>
        </form>
      </motion.aside>
    </motion.div>
  );
}
