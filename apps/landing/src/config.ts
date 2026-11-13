/** Web app base URL; the "Get started" buttons link here. */
export const APP_URL = (import.meta.env.PUBLIC_APP_URL ?? "http://localhost:5173").replace(/\/$/, "");
/** Scene used by "Watch demo". */
export const DEMO_URL = `${APP_URL}/scene/who-wants-to-be-king`;
