import { adminClient, anonymousClient, inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { AUTH_BASE_PATH, userAdditionalFields } from "./fields";

/** Plugins every client needs so its types match the server config. */
export function clientPlugins() {
  return [adminClient(), anonymousClient(), inferAdditionalFields({ user: userAdditionalFields })];
}

/**
 * Better Auth React client for the web app. With no baseURL it calls the
 * same origin (`/api/auth`, proxied to the backend), so cookies are first-party.
 */
export function createWebAuthClient(baseURL?: string) {
  return createAuthClient({
    ...(baseURL ? { baseURL } : {}),
    basePath: AUTH_BASE_PATH,
    plugins: clientPlugins(),
  });
}

export type WebAuthClient = ReturnType<typeof createWebAuthClient>;
export type ClientSession = WebAuthClient["$Infer"]["Session"];
export type SessionUser = ClientSession["user"];
