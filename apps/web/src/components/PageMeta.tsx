import { useEffect } from "react";

/**
 * Sets the page title and description on the tags already in index.html
 * (kept there so crawlers and link previews see them without running JS).
 */
export function PageMeta({ title, description }: { title: string; description?: string }) {
  useEffect(() => {
    document.title = title;
    if (description) document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [title, description]);
  return null;
}
