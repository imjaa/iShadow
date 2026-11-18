import { type ExpoClientStorage, expoClient } from "@better-auth/expo/client";
import { createAuthClient } from "better-auth/react";
import { clientPlugins } from "./client";
import { APP_SCHEME, AUTH_BASE_PATH } from "./fields";

/** Pass `import * as SecureStore from "expo-secure-store"`. */
export type SecureStorage = ExpoClientStorage;

/**
 * Better Auth client for the Expo app (not wired up yet: apps/mobile is still empty).
 * `baseURL` is the backend's public URL; sessions are kept in SecureStore.
 */
export function createMobileAuthClient({ baseURL, storage }: { baseURL: string; storage: SecureStorage }) {
  return createAuthClient({
    baseURL,
    basePath: AUTH_BASE_PATH,
    plugins: [expoClient({ scheme: APP_SCHEME, storagePrefix: APP_SCHEME, storage }), ...clientPlugins()],
  });
}
