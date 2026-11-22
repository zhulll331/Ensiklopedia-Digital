export interface EdmbLogoProps {
  variant?: "default" | "on-dark";
  size?: number;
  customLogoUrl?: string | null;
  className?: string;
}

function isSafeLogoUrl(raw?: string | null): raw is string {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".supabase.co") &&
      parsed.pathname.startsWith("/storage/v1/object/public/")
    );
  } catch {
    return false;
  }
}

/**
 * Logo minimalis EDMB (menhir tegak + buku terbuka + aksen matahari).
 * Menggunakan inline SVG ringan bebas permintaan jaringan eksternal agar aman CSP di /tugas.
 */
export function EdmbLogo({
  variant = "default",
  size = 36,
  customLogoUrl,
  className = "",
}: EdmbLogoProps) {
  if (isSafeLogoUrl(customLogoUrl)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- URL logo dinamis terkurasi berukuran ikon kecil tanpa memicu fallback domain
      <img
        src={customLogoUrl}
        alt=""
        width={size}
        height={size}
        aria-hidden="true"
        decoding="async"
        className={`shrink-0 rounded-[10px] object-contain ${className}`.trim()}
      />
    );
  }

  const isOnDark = variant === "on-dark";
  const fgColor = isOnDark ? "#fbefcf" : "#faf6ee";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`.trim()}
    >
      {isOnDark ? (
        <rect
          x="2"
          y="2"
          width="36"
          height="36"
          rx="10"
          fill="#ffffff"
          fillOpacity="0.12"
          stroke="#ffffff"
          strokeOpacity="0.3"
          strokeWidth="1.5"
        />
      ) : (
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#1f4d38" />
      )}
      <circle cx="20" cy="9.5" r="2.3" fill="#e0a526" />
      <path
        d="M18.2 14.2C18.5 13 21.5 13 21.8 14.2L23.8 25.2H16.2L18.2 14.2Z"
        fill={fgColor}
      />
      <path
        d="M9.5 29C13 26.4 16.8 26.5 20 29C23.2 26.5 27 26.4 30.5 29"
        stroke={fgColor}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
