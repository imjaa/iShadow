import { AnimatePresence, motion } from "framer-motion";
import { Route, Routes, useLocation } from "react-router";
import { HomePage } from "./pages/HomePage";
import { ScenePage } from "./pages/ScenePage";

function NotFound() {
  return <div className="grid min-h-dvh place-items-center text-steel-500">Page not found</div>;
}

export function App() {
  const location = useLocation();
  return (
    <div className="grain min-h-dvh">
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/scene/:slug" element={<ScenePage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
