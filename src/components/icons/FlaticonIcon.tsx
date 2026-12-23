import type { SVGProps } from "react";

export const FLATICON_SPRITE_HREF = "/icons/flaticon-uicons.svg";

export const FLATICON_ICON_IDS = [
  "fi-rr-exclamation",
  "fi-rr-triangle-warning",
  "fi-rr-archive",
  "fi-rr-arrow-small-down",
  "fi-rr-arrow-small-left",
  "fi-rr-arrow-small-right",
  "fi-rr-arrow-small-up",
  "fi-rr-ban",
  "fi-rr-book-open-cover",
  "fi-rr-bookmark",
  "fi-sr-bookmark",
  "fi-rr-check",
  "fi-rr-check-circle",
  "fi-rr-angle-small-left",
  "fi-rr-angle-small-right",
  "fi-rr-clipboard-list",
  "fi-rr-clock",
  "fi-rr-clock-three",
  "fi-rr-map-location-track",
  "fi-rr-duplicate",
  "fi-rr-database",
  "fi-rr-download",
  "fi-rr-arrow-up-right-from-square",
  "fi-rr-eye",
  "fi-rr-eye-crossed",
  "fi-rr-memo-circle-check",
  "fi-rr-file-edit",
  "fi-rr-document",
  "fi-rr-clapperboard-play",
  "fi-rr-filter",
  "fi-rr-graduation-cap",
  "fi-rr-quiz-alt",
  "fi-rr-home",
  "fi-rr-picture",
  "fi-rr-key",
  "fi-rr-apps",
  "fi-rr-life-ring",
  "fi-rr-link-alt",
  "fi-rr-lock",
  "fi-rr-sign-out-alt",
  "fi-rr-marker",
  "fi-rr-menu-burger",
  "fi-rr-pause",
  "fi-rr-pencil",
  "fi-rr-play",
  "fi-rr-plus",
  "fi-rr-add",
  "fi-rr-refresh",
  "fi-rr-rotate-left",
  "fi-rr-disk",
  "fi-rr-school",
  "fi-rr-scroll-document-story",
  "fi-rr-search",
  "fi-rr-paper-plane",
  "fi-rr-settings",
  "fi-rr-shield-exclamation",
  "fi-rr-shield-check",
  "fi-rr-shield-slash",
  "fi-rr-sparkles",
  "fi-rr-trash",
  "fi-rr-upload",
  "fi-rr-user-check",
  "fi-rr-user-add",
  "fi-rr-user-xmark",
  "fi-rr-users-alt",
  "fi-rr-wifi-slash",
  "fi-rr-wrench-simple",
  "fi-rr-cross-small",
  "fi-rr-cross-circle",
] as const;

export type FlaticonIconId = (typeof FLATICON_ICON_IDS)[number];

export interface FlaticonIconProps
  extends Omit<SVGProps<SVGSVGElement>, "name" | "children" | "width" | "height"> {
  name: FlaticonIconId;
  size?: number | string;
  label?: string;
  /** Diabaikan karena glyph Flaticon UIcons berbentuk filled vector; tetap diterima untuk kompatibilitas pemanggil. */
  strokeWidth?: number;
}

export function FlaticonIcon({
  name,
  size = 24,
  label,
  className,
  role,
  strokeWidth: _ignoredStrokeWidth,
  "aria-label": ariaLabelProp,
  "aria-hidden": ariaHiddenProp,
  ...rest
}: FlaticonIconProps) {
  void _ignoredStrokeWidth;
  const resolvedLabel = label ?? ariaLabelProp;
  const isInformative = Boolean(resolvedLabel);

  return (
    <svg
      width={size}
      height={size}
      focusable="false"
      role={isInformative ? (role ?? "img") : role}
      aria-label={isInformative ? resolvedLabel : undefined}
      aria-hidden={isInformative ? ariaHiddenProp : (ariaHiddenProp ?? true)}
      className={
        className
          ? `pointer-events-none shrink-0 ${className}`
          : "pointer-events-none shrink-0"
      }
      {...rest}
    >
      <use href={`${FLATICON_SPRITE_HREF}#${name}`} />
    </svg>
  );
}
