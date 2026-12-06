/**
 * Line icons for the account screens, drawn in the same 24px style as the
 * inline SVGs on the static pages (stroke only; colour and size come from
 * ovii.css: `.ring svg`, `.calm svg`). They replace the old emoji, which
 * render as boxes or split skin-tone swatches on older Android phones.
 */
const PATHS = {
  // the "Create your account" icon from the home page steps
  userPlus: <><circle cx="10" cy="8" r="3.5" /><path d="M3 20c0-3.5 3-6 7-6s7 2.5 7 6M19 8v6M16 11h6" /></>,
  signIn: <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" />,
  // the "Account safeguards" shield from the home page
  shieldCheck: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  bolt: <path d="M13 2L5 13h6l-1 9 8-11h-6z" />,
  check: <><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></>,
  timer: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9 2h6" /></>,
} as const;

export type SiteIconName = keyof typeof PATHS;

export function SiteIcon({ name }: { name: SiteIconName }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}
