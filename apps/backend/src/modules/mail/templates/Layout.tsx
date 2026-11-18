import type { CSSProperties, ReactNode } from "react";

/**
 * Branded email shell (dark, cinematic, matches the app). Table layout and inline
 * styles only, because email clients ignore most CSS.
 */
const c = {
  void: "#050608",
  night: "#0d0f13",
  iron: "#171a20",
  ember: "#ff8a1f",
  text: "#c9ccd3",
  muted: "#7d828c",
  white: "#f5f6f8",
};

const font = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export function Layout({ preview, children }: { preview: string; children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="dark" />
        <title>ShadowSpeak</title>
      </head>
      <body style={{ margin: 0, padding: 0, backgroundColor: c.void, fontFamily: font }}>
        {/* inbox preview line */}
        <div style={{ display: "none", maxHeight: 0, overflow: "hidden" }}>{preview}</div>
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ backgroundColor: c.void }}>
          <tbody>
            <tr>
              <td align="center" style={{ padding: "40px 16px" }}>
                <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ maxWidth: 520 }}>
                  <tbody>
                    <tr>
                      <td style={{ paddingBottom: 24, fontSize: 28, fontWeight: 800, letterSpacing: "0.04em" }}>
                        <span style={{ color: c.white }}>SHADOW</span>
                        <span style={{ color: c.ember }}>SPEAK</span>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ backgroundColor: c.night, border: `1px solid ${c.iron}`, borderRadius: 14, padding: "36px 32px" }}>{children}</td>
                    </tr>
                    <tr>
                      <td style={{ paddingTop: 20, fontSize: 12, lineHeight: "18px", color: c.muted }}>
                        You're receiving this because someone used this address on ShadowSpeak. If it wasn't you, ignore this email.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  );
}

export const styles = {
  h1: { margin: "0 0 12px", fontSize: 24, lineHeight: "30px", color: c.white, fontWeight: 700 } satisfies CSSProperties,
  p: { margin: "0 0 20px", fontSize: 15, lineHeight: "24px", color: c.text } satisfies CSSProperties,
  small: { margin: "20px 0 0", fontSize: 12, lineHeight: "18px", color: c.muted, wordBreak: "break-all" } satisfies CSSProperties,
  link: { color: c.ember } satisfies CSSProperties,
};

export function Button({ href, children }: { href: string; children: ReactNode }) {
  return (
    <table role="presentation" cellPadding={0} cellSpacing={0}>
      <tbody>
        <tr>
          <td style={{ borderRadius: 999, backgroundColor: c.ember }}>
            <a
              href={href}
              style={{ display: "inline-block", padding: "13px 28px", fontSize: 15, fontWeight: 700, color: c.void, textDecoration: "none", borderRadius: 999 }}
            >
              {children}
            </a>
          </td>
        </tr>
      </tbody>
    </table>
  );
}
