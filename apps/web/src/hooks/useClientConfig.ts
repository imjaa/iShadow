import { useEffect, useState } from "react";
import { api, type ClientConfig } from "@/lib/api";

let cached: Promise<ClientConfig> | null = null;
const load = () =>
  (cached ??= api.config().catch(() => {
    cached = null; // retry next time
    return { googleEnabled: false, emailPasswordEnabled: false, maxUploadMb: 0 };
  }));

/** Which sign-in methods the server offers (from GET /api/config). `null` while loading. */
export function useClientConfig() {
  const [config, setConfig] = useState<ClientConfig | null>(null);
  useEffect(() => {
    let alive = true;
    void load().then((c) => alive && setConfig(c));
    return () => {
      alive = false;
    };
  }, []);
  return config;
}
