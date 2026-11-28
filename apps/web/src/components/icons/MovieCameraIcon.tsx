/**
 * Filled movie camera: two film reels on top, a body with a play triangle cut out,
 * and a lens on the right. Uses currentColor, sized like a lucide icon (24×24).
 */
export function MovieCameraIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden focusable="false">
      {/* reels (rings) */}
      <path
        fillRule="evenodd"
        d="M7 2a3.4 3.4 0 1 1 0 6.8A3.4 3.4 0 0 1 7 2Zm0 1.9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM13.6 3a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6Zm0 1.7a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z"
      />
      {/* body with the play triangle cut out */}
      <path
        fillRule="evenodd"
        d="M4.6 9.4h9.6a2.4 2.4 0 0 1 2.4 2.4v7.4a2.4 2.4 0 0 1-2.4 2.4H4.6a2.4 2.4 0 0 1-2.4-2.4v-7.4a2.4 2.4 0 0 1 2.4-2.4Zm3.6 3.4c-.4-.25-.9.04-.9.5v4.4c0 .46.5.75.9.5l3.6-2.2a.58.58 0 0 0 0-1Z"
      />
      {/* lens */}
      <path d="M17.6 13.2 20.7 10.6c.5-.42 1.3-.06 1.3.6v8.6c0 .66-.8 1.02-1.3.6l-3.1-2.6Z" />
    </svg>
  );
}
