/**
 * Mixes the scene audio and the mic into one MediaStream for MediaRecorder.
 *
 * `createMediaElementSource` can only be called ONCE per media element, and
 * afterwards the element's audio only reaches the speakers through the graph.
 * So we cache the source node and connect it to the speakers once.
 */
let sharedCtx: AudioContext | null = null;
const elementSources = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();

/** Call from a user gesture (e.g. the Record click) so the context starts running. */
export async function getAudioContext(): Promise<AudioContext> {
  sharedCtx ??= new AudioContext({ latencyHint: "interactive" });
  if (sharedCtx.state === "suspended") {
    // resume() stays pending forever without a user gesture, so don't hang on it.
    await Promise.race([sharedCtx.resume(), new Promise((r) => setTimeout(r, 1500))]);
    if ((sharedCtx.state as AudioContextState) !== "running") throw new Error("The browser blocked audio. Click Record again.");
  }
  return sharedCtx;
}

export interface AudioMix {
  stream: MediaStream;
  dispose(): void;
}

export async function createAudioMix(opts: {
  sceneEl?: HTMLMediaElement | null;
  micStream?: MediaStream | null;
  /** Scene audio from a tab capture (YouTube scenes). Recorded only; the user already hears it. */
  sceneStream?: MediaStream | null;
  sceneGain?: number;
  micGain?: number;
}): Promise<AudioMix> {
  const ctx = await getAudioContext();
  const dest = ctx.createMediaStreamDestination();
  const nodes: AudioNode[] = [];

  if (opts.sceneEl) {
    let src = elementSources.get(opts.sceneEl);
    if (!src) {
      src = ctx.createMediaElementSource(opts.sceneEl);
      src.connect(ctx.destination); // keep hearing the scene
      elementSources.set(opts.sceneEl, src);
    }
    const g = ctx.createGain();
    g.gain.value = opts.sceneGain ?? 0.9;
    src.connect(g).connect(dest);
    nodes.push(g);
  }

  if (opts.sceneStream && opts.sceneStream.getAudioTracks().length > 0) {
    const tab = ctx.createMediaStreamSource(opts.sceneStream);
    const g = ctx.createGain();
    g.gain.value = opts.sceneGain ?? 0.9;
    tab.connect(g).connect(dest); // not to speakers: the tab is already playing it
    nodes.push(tab, g);
  }

  if (opts.micStream && opts.micStream.getAudioTracks().length > 0) {
    const mic = ctx.createMediaStreamSource(opts.micStream);
    const g = ctx.createGain();
    g.gain.value = opts.micGain ?? 1;
    mic.connect(g).connect(dest); // NOT to speakers: that would feed back
    nodes.push(mic, g);
  }

  return {
    stream: dest.stream,
    dispose() {
      for (const n of nodes) n.disconnect();
      // The scene source was connected to g (now disconnected). Its link to the speakers stays.
    },
  };
}
