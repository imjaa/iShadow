import { api } from "@/lib/api";
import { useAsync } from "./useAsync";

export const useScenes = () => useAsync((signal) => api.listScenes(signal), []);
export const useScene = (slug: string) => useAsync((signal) => api.getScene(slug, signal), [slug]);
