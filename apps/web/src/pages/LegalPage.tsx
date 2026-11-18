import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { PageMeta } from "@/components/PageMeta";
import { SiteFooter } from "@/components/landing/Sections";

function Legal({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="text-steel-300">
      <PageMeta title={`${title} · ShadowSpeak`} description={`ShadowSpeak ${title.toLowerCase()}.`} />
      <header className="mx-auto flex h-20 max-w-page items-center px-5 sm:px-8">
        <Logo className="text-3xl" />
      </header>
      <main className="mx-auto max-w-2xl px-5 py-12 sm:px-8">
        <h1 className="display text-6xl">{title}</h1>
        <div className="mt-8 space-y-4 leading-relaxed text-steel-300">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function PrivacyPage() {
  return (
    <Legal title="Privacy">
      <p>
        ShadowSpeak runs in your browser. Your camera and microphone are only used while you record, and recordings stay on your device unless you
        choose to convert them to MP4. In that case the file is sent to our server, converted, returned to you and deleted.
      </p>
      <p className="text-steel-500">This is a placeholder policy for the MVP. Replace it with your final privacy policy before launch.</p>
    </Legal>
  );
}

export function TermsPage() {
  return (
    <Legal title="Terms">
      <p>ShadowSpeak is provided as-is for personal language practice. Scenes remain the property of their respective rights holders.</p>
      <p className="text-steel-500">These are placeholder terms for the MVP. Replace them with your final terms of service before launch.</p>
    </Legal>
  );
}
