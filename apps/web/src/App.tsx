import { AnimatePresence, motion } from "framer-motion";
import { Film } from "lucide-react";
import { Link, Route, Routes, useLocation } from "react-router";
import { PageMeta } from "./components/PageMeta";
import { AppShell } from "./components/shell/AppShell";
import { buttonVariants } from "./components/ui/button";
import { LandingPage } from "./pages/LandingPage";
import { PrivacyPage, TermsPage } from "./pages/LegalPage";
import { ScenePage } from "./pages/ScenePage";
import { ScenesPage } from "./pages/ScenesPage";
import { SCENES_PATH } from "./lib/routes";
import { RequireAdmin, RequireAuth, RequireAuthUnlessDemo } from "./components/auth/RequireAuth";
import { AdminScenesPage } from "./pages/admin/AdminScenesPage";
import { OnboardingPage } from "./pages/auth/OnboardingPage";
import { ForgotPasswordPage, ResetPasswordPage } from "./pages/auth/PasswordPages";
import { SignInPage } from "./pages/auth/SignInPage";
import { SignUpPage } from "./pages/auth/SignUpPage";
import { VerifyEmailPage } from "./pages/auth/VerifyEmailPage";
import { AccountPage } from "./pages/me/AccountPage";
import { MyProgressPage } from "./pages/me/MyProgressPage";
import { MyRecordingsPage } from "./pages/me/MyRecordingsPage";

/** Pages outside the app shell (landing, legal, auth). Everything else renders inside AppShell. */
const STANDALONE_PATHS = new Set(["/", "/privacy", "/terms", "/sign-in", "/sign-up", "/verify-email", "/forgot-password", "/reset-password", "/onboarding"]);

function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <PageMeta title="Page not found · iShadow" />
      <main className="grid flex-1 place-items-center px-4 py-20 text-center">
        <div className="flex max-w-sm flex-col items-center gap-4">
          <span className="grid size-14 place-items-center rounded-full bg-white/[0.04] text-steel-300" aria-hidden>
            <Film className="size-6" />
          </span>
          <h1 className="font-display text-5xl tracking-display text-steel-50">Scene missing</h1>
          <p className="text-steel-300">This page isn't in the script. It may have moved, or the link is wrong.</p>
          <Link to={SCENES_PATH} className={buttonVariants()}>
            Browse scenes
          </Link>
        </div>
      </main>
    </div>
  );
}

export function App() {
  const location = useLocation();
  return (
    <div className="grain min-h-dvh">
      {/* New page starts at the top (after the old one has faded out). */}
      <AnimatePresence mode="wait" onExitComplete={() => window.scrollTo({ top: 0, behavior: "instant" })}>
        <motion.div
          // App pages share one key so the sidebar shell stays mounted; it fades its own content.
          key={STANDALONE_PATHS.has(location.pathname) ? location.pathname : "app"}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <Routes location={location}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />

            {/* auth */}
            <Route path="/sign-in" element={<SignInPage />} />
            <Route path="/sign-up" element={<SignUpPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />

            {/* app pages: left sidebar (bottom tabs on phones) */}
            <Route element={<AppShell />}>
              {/* Visitors who aren't signed in may only open the demo scene. */}
              <Route path={SCENES_PATH} element={<RequireAuth><ScenesPage /></RequireAuth>} />
              <Route path="/scene/:slug" element={<RequireAuthUnlessDemo><ScenePage /></RequireAuthUnlessDemo>} />
              <Route path="/account" element={<RequireAuth><AccountPage /></RequireAuth>} />
              <Route path="/me/recordings" element={<RequireAuth><MyRecordingsPage /></RequireAuth>} />
              <Route path="/me/progress" element={<RequireAuth><MyProgressPage /></RequireAuth>} />
              <Route path="/admin/scenes" element={<RequireAdmin><AdminScenesPage /></RequireAdmin>} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
