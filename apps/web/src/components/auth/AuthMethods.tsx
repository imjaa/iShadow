import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { FormAlert } from "@/components/ui/form";
import { useClientConfig } from "@/hooks/useClientConfig";
import { GoogleButton } from "./GoogleButton";

/**
 * The sign-in options the server offers: Google, plus the email form (`children`)
 * when email + password is enabled (EMAIL_PASSWORD_AUTH on the backend).
 */
export function AuthMethods({ next, googleLabel, children }: { next: string; googleLabel: string; children: ReactNode }) {
  const config = useClientConfig();
  if (!config) {
    return (
      <div className="grid h-11 place-items-center">
        <Loader2 className="size-5 animate-spin text-steel-500" />
      </div>
    );
  }
  if (!config.googleEnabled && !config.emailPasswordEnabled) {
    return (
      <FormAlert>
        Sign-in isn't set up yet. The site owner needs to add Google credentials (<code className="text-ember-400">GOOGLE_CLIENT_ID</code> /{" "}
        <code className="text-ember-400">GOOGLE_CLIENT_SECRET</code>) to the backend.
      </FormAlert>
    );
  }
  return (
    <>
      <GoogleButton next={next} label={googleLabel} divider={config.emailPasswordEnabled} />
      {config.emailPasswordEnabled && children}
    </>
  );
}

/** True when the email + password form is offered. */
export function useEmailPasswordEnabled() {
  return useClientConfig()?.emailPasswordEnabled ?? false;
}
