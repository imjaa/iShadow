import { render } from "@react-email/render";
import type { ReactElement } from "react";
import type { MailMessage } from "../mailer";
import { Button, Layout, styles } from "./Layout";

function VerifyEmail({ name, url }: { name: string; url: string }) {
  return (
    <Layout preview="Confirm your email to start saving your duets.">
      <h1 style={styles.h1}>Confirm your email</h1>
      <p style={styles.p}>Hi {name}, welcome to ShadowSpeak. Confirm your email address to save recordings to your library.</p>
      <Button href={url}>Confirm email</Button>
      <p style={styles.small}>
        Or paste this link into your browser:{" "}
        <a href={url} style={styles.link}>
          {url}
        </a>
      </p>
    </Layout>
  );
}

function ResetPassword({ name, url }: { name: string; url: string }) {
  return (
    <Layout preview="Reset your ShadowSpeak password.">
      <h1 style={styles.h1}>Reset your password</h1>
      <p style={styles.p}>Hi {name}, we got a request to reset your password. The link expires in 1 hour.</p>
      <Button href={url}>Choose a new password</Button>
      <p style={styles.small}>
        Didn't ask for this? You can ignore this email; your password won't change. Link:{" "}
        <a href={url} style={styles.link}>
          {url}
        </a>
      </p>
    </Layout>
  );
}

async function build(to: string, subject: string, node: ReactElement): Promise<MailMessage> {
  const [html, text] = await Promise.all([render(node), render(node, { plainText: true })]);
  return { to, subject, html, text };
}

export const emails = {
  verify: (to: string, name: string, url: string) => build(to, "Confirm your email · ShadowSpeak", <VerifyEmail name={name} url={url} />),
  resetPassword: (to: string, name: string, url: string) => build(to, "Reset your password · ShadowSpeak", <ResetPassword name={name} url={url} />),
};
