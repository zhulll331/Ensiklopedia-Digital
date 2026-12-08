import type { ReactNode } from "react";

interface SkeletonWrapperProps {
  label: string;
  className?: string;
  children: ReactNode;
}

export function SkeletonContainer({
  label,
  className,
  children,
}: SkeletonWrapperProps) {
  return (
    <div aria-busy="true" className={className}>
      <progress aria-label={label} className="visually-hidden" />
      <div aria-hidden="true" inert className="contents">
        {children}
      </div>
    </div>
  );
}

export function SkeletonHeroPage() {
  return (
    <SkeletonContainer label="Memuat beranda EDMB">
      <div>
        <section className="relative overflow-hidden bg-[#1f4d38] pt-28 pb-32 sm:pt-32 sm:pb-40 lg:pt-36 lg:pb-44">
          <div className="mx-auto max-w-[75rem] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-5">
              <div className="edmb-skeleton-on-dark h-8 w-52 rounded-full" />
              <div className="space-y-3">
                <div className="edmb-skeleton-on-dark h-11 w-full max-w-xl rounded-xl" />
                <div className="edmb-skeleton-on-dark h-11 w-3/4 rounded-xl" />
              </div>
              <div className="space-y-2 pt-1">
                <div className="edmb-skeleton-on-dark h-4 w-full max-w-lg" />
                <div className="edmb-skeleton-on-dark h-4 w-5/6 max-w-md" />
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <div className="edmb-skeleton-on-dark h-12 w-44 rounded-full" />
                <div className="edmb-skeleton-on-dark h-12 w-40 rounded-full" />
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-[75rem] space-y-10 px-4 pb-12 sm:px-6 lg:px-8">
          <div className="relative z-20 -mt-20 grid gap-5 sm:-mt-24 sm:grid-cols-2 lg:-mt-28 lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="glass-surface space-y-3 rounded-[24px] p-5"
              >
                <div className="edmb-skeleton h-11 w-11 rounded-2xl" />
                <div className="edmb-skeleton h-5 w-3/4" />
                <div className="space-y-1.5">
                  <div className="edmb-skeleton h-3.5 w-full" />
                  <div className="edmb-skeleton h-3.5 w-5/6" />
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-4 rounded-[24px] border border-[#d6cec1] bg-white p-6 sm:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="space-y-2">
                <div className="edmb-skeleton h-8 w-20" />
                <div className="edmb-skeleton h-4 w-36" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </SkeletonContainer>
  );
}

export function SkeletonCatalogPage({
  label = "Memuat katalog halaman",
  hasFilter = false,
  hasTabs = false,
  hasMap = false,
  columns = 3,
  cards = 3,
}: {
  label?: string;
  hasFilter?: boolean;
  hasTabs?: boolean;
  hasMap?: boolean;
  columns?: 2 | 3;
  cards?: number;
}) {
  const gridCols = columns === 2 ? "md:grid-cols-2" : "md:grid-cols-3";

  return (
    <SkeletonContainer
      label={label}
      className="mx-auto max-w-[75rem] space-y-8 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="space-y-3">
        <div className="edmb-skeleton h-4 w-44 rounded-full" />
        <div className="edmb-skeleton h-10 w-full max-w-md rounded-xl" />
        <div className="edmb-skeleton h-4 w-full max-w-2xl" />
      </div>

      {hasFilter ? (
        <div className="flex flex-col gap-4 rounded-[24px] border border-[#d6cec1] bg-white p-5 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-2">
            <div className="edmb-skeleton h-4 w-36" />
            <div className="edmb-skeleton h-12 w-full rounded-[10px]" />
          </div>
          <div className="w-full space-y-2 sm:w-44">
            <div className="edmb-skeleton h-4 w-24" />
            <div className="edmb-skeleton h-12 w-full rounded-[10px]" />
          </div>
          <div className="edmb-skeleton h-12 w-full rounded-full sm:w-36" />
        </div>
      ) : null}

      {hasTabs ? (
        <div className="flex flex-wrap gap-2 border-b border-[#d6cec1] pb-3">
          <div className="edmb-skeleton h-11 w-28 rounded-full" />
          <div className="edmb-skeleton h-11 w-28 rounded-full" />
          <div className="edmb-skeleton h-11 w-32 rounded-full" />
        </div>
      ) : null}

      {hasMap ? (
        <div className="rounded-[24px] border border-[#d6cec1] bg-white p-5">
          <div className="edmb-skeleton h-64 w-full rounded-2xl" />
        </div>
      ) : null}

      <div className={`grid gap-5 ${gridCols}`}>
        {Array.from({ length: cards }).map((_, idx) => (
          <div
            key={idx}
            className="flex flex-col space-y-4 rounded-[24px] border border-[#d6cec1] bg-white p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="edmb-skeleton h-6 w-24 rounded-full" />
              <div className="edmb-skeleton h-4 w-16" />
            </div>
            <div className="edmb-skeleton h-6 w-4/5" />
            <div className="space-y-2">
              <div className="edmb-skeleton h-4 w-full" />
              <div className="edmb-skeleton h-4 w-5/6" />
            </div>
            <div className="pt-2">
              <div className="edmb-skeleton h-11 w-full rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonContainer>
  );
}

export function SkeletonArticlePage({
  label = "Memuat bacaan",
  narrow = false,
}: {
  label?: string;
  narrow?: boolean;
}) {
  const maxWidth = narrow ? "max-w-[54rem]" : "max-w-[75rem]";

  return (
    <SkeletonContainer
      label={label}
      className={`mx-auto ${maxWidth} space-y-6 px-4 py-8 sm:px-6 lg:px-8`}
    >
      <div className="edmb-skeleton h-6 w-44" />

      <div className="space-y-6 rounded-[24px] border border-[#d6cec1] bg-white p-6 sm:p-8">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <div className="edmb-skeleton h-6 w-28 rounded-full" />
            <div className="edmb-skeleton h-6 w-36 rounded-full" />
          </div>
          <div className="edmb-skeleton h-10 w-3/4 rounded-xl" />
          <div className="edmb-skeleton h-4 w-full max-w-2xl" />
        </div>

        <div className="edmb-skeleton h-56 w-full rounded-2xl" />

        <div className="space-y-3">
          <div className="edmb-skeleton h-4 w-full" />
          <div className="edmb-skeleton h-4 w-11/12" />
          <div className="edmb-skeleton h-4 w-5/6" />
          <div className="edmb-skeleton h-4 w-full" />
          <div className="edmb-skeleton h-4 w-4/5" />
        </div>
      </div>
    </SkeletonContainer>
  );
}

export function SkeletonTableCard({
  label = "Memuat daftar tabel",
  rows = 4,
}: {
  label?: string;
  rows?: number;
}) {
  return (
    <SkeletonContainer
      label={label}
      className="mx-auto max-w-[75rem] space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="space-y-2">
        <div className="edmb-skeleton h-4 w-40 rounded-full" />
        <div className="edmb-skeleton h-10 w-72 rounded-xl" />
        <div className="edmb-skeleton h-4 w-full max-w-2xl" />
      </div>

      <div className="space-y-3 rounded-[24px] border border-[#d6cec1] bg-white p-6">
        <div className="edmb-skeleton h-5 w-64" />
        <div className="space-y-3 pt-2">
          {Array.from({ length: rows }).map((_, idx) => (
            <div
              key={idx}
              className="grid gap-3 border-b border-[#efeae2] pb-3 sm:grid-cols-4"
            >
              <div className="edmb-skeleton h-5 w-full" />
              <div className="edmb-skeleton h-5 w-3/4" />
              <div className="edmb-skeleton h-5 w-1/2" />
              <div className="edmb-skeleton h-5 w-2/3" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonContainer>
  );
}

export function SkeletonAuthCard({
  label = "Memuat halaman autentikasi",
}: {
  label?: string;
}) {
  return (
    <SkeletonContainer
      label={label}
      className="mx-auto max-w-2xl space-y-6 px-4 py-10 sm:px-6"
    >
      <div className="space-y-6 rounded-[24px] border border-[#d6cec1] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="edmb-skeleton h-6 w-52 rounded-full" />
            <div className="edmb-skeleton h-9 w-64 rounded-xl" />
          </div>
          <div className="edmb-skeleton h-11 w-32 rounded-full" />
        </div>

        <div className="space-y-4 rounded-2xl border border-[#efeae2] bg-[#faf6ee] p-5">
          <div className="space-y-2">
            <div className="edmb-skeleton h-4 w-28" />
            <div className="edmb-skeleton h-12 w-full rounded-[10px]" />
          </div>
          <div className="space-y-2">
            <div className="edmb-skeleton h-4 w-28" />
            <div className="edmb-skeleton h-12 w-full rounded-[10px]" />
          </div>
          <div className="edmb-skeleton h-12 w-44 rounded-full" />
        </div>
      </div>
    </SkeletonContainer>
  );
}

export function SkeletonStudentTask() {
  return (
    <SkeletonContainer
      label="Memeriksa sesi tugas"
      className="space-y-4 py-2"
    >
      <div className="space-y-2 rounded-2xl border border-[#efeae2] bg-[#faf6ee] p-4">
        <div className="edmb-skeleton h-4 w-3/4" />
        <div className="edmb-skeleton h-4 w-1/2" />
      </div>
      <div className="space-y-2">
        <div className="edmb-skeleton h-4 w-44" />
        <div className="edmb-skeleton h-14 w-full rounded-[10px]" />
      </div>
      <div className="edmb-skeleton h-12 w-full rounded-full" />
    </SkeletonContainer>
  );
}

export function SkeletonTeacherPortal() {
  return (
    <SkeletonContainer label="Memuat portal guru" className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {[0, 1].map((idx) => (
          <div
            key={idx}
            className="space-y-3 rounded-2xl border border-[#d6cec1] bg-[#faf6ee]/60 p-5"
          >
            <div className="edmb-skeleton h-5 w-36" />
            <div className="edmb-skeleton h-4 w-full" />
            <div className="edmb-skeleton h-11 w-40 rounded-full" />
          </div>
        ))}
      </div>

      <div className="space-y-3 rounded-2xl border border-[#d6cec1] bg-white p-5">
        <div className="edmb-skeleton h-6 w-56" />
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="grid gap-3 border-b border-[#efeae2] pb-3 sm:grid-cols-4"
          >
            <div className="edmb-skeleton h-5 w-full" />
            <div className="edmb-skeleton h-5 w-2/3" />
            <div className="edmb-skeleton h-5 w-1/2" />
            <div className="edmb-skeleton h-5 w-3/4" />
          </div>
        ))}
      </div>
    </SkeletonContainer>
  );
}

export function SkeletonSupportResults() {
  return (
    <SkeletonContainer
      label="Memuat hasil kiriman terbatas"
      className="space-y-3 rounded-2xl border border-[#d6cec1] bg-[#faf6ee] p-5"
    >
      <div className="edmb-skeleton h-5 w-52" />
      {[0, 1, 2].map((idx) => (
        <div
          key={idx}
          className="grid gap-3 border-b border-[#efeae2] pb-3 sm:grid-cols-4"
        >
          <div className="edmb-skeleton h-5 w-full" />
          <div className="edmb-skeleton h-5 w-2/3" />
          <div className="edmb-skeleton h-5 w-1/2" />
          <div className="edmb-skeleton h-5 w-3/4" />
        </div>
      ))}
    </SkeletonContainer>
  );
}

export function SkeletonAdminModule({
  variant = "table",
  label = "Memuat modul admin",
}: {
  variant?: "overview" | "table" | "editor" | "settings";
  label?: string;
}) {
  return (
    <SkeletonContainer label={label} className="space-y-4">
      <div className="edmb-skeleton h-5 w-56" />

      <div className="space-y-6 rounded-[24px] border border-[#d6cec1] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="edmb-skeleton h-4 w-44 rounded-full" />
            <div className="edmb-skeleton h-9 w-72 rounded-xl" />
            <div className="edmb-skeleton h-4 w-full max-w-xl" />
          </div>
          <div className="edmb-skeleton h-11 w-40 rounded-full" />
        </div>

        {variant === "overview" ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-2xl border border-[#d6cec1] bg-[#faf6ee]/60 p-4"
                >
                  <div className="edmb-skeleton h-5 w-20 rounded-full" />
                  <div className="edmb-skeleton h-8 w-12" />
                </div>
              ))}
            </div>
            <div className="space-y-3 rounded-2xl border border-[#d6cec1] p-5">
              <div className="edmb-skeleton h-6 w-52" />
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="edmb-skeleton h-12 w-full rounded-xl"
                />
              ))}
            </div>
          </>
        ) : null}

        {variant === "table" ? (
          <>
            <div className="grid gap-3 rounded-2xl border border-[#efeae2] bg-[#faf6ee]/60 p-4 sm:grid-cols-3">
              <div className="edmb-skeleton h-11 w-full rounded-xl" />
              <div className="edmb-skeleton h-11 w-full rounded-xl" />
              <div className="edmb-skeleton h-11 w-full rounded-xl" />
            </div>
            <div className="space-y-3 rounded-2xl border border-[#d6cec1] p-4">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="grid gap-3 border-b border-[#efeae2] pb-3 sm:grid-cols-4"
                >
                  <div className="edmb-skeleton h-5 w-full" />
                  <div className="edmb-skeleton h-5 w-3/4" />
                  <div className="edmb-skeleton h-5 w-2/3" />
                  <div className="edmb-skeleton h-5 w-1/2" />
                </div>
              ))}
            </div>
          </>
        ) : null}

        {variant === "editor" ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="edmb-skeleton h-12 w-full rounded-xl" />
              <div className="edmb-skeleton h-28 w-full rounded-xl" />
              <div className="edmb-skeleton h-48 w-full rounded-xl" />
            </div>
            <div className="space-y-4 rounded-2xl border border-[#d6cec1] bg-[#faf6ee]/60 p-4 lg:col-span-4">
              <div className="edmb-skeleton h-6 w-36" />
              <div className="edmb-skeleton h-4 w-full" />
              <div className="edmb-skeleton h-4 w-5/6" />
              <div className="edmb-skeleton h-12 w-full rounded-full" />
            </div>
          </div>
        ) : null}

        {variant === "settings" ? (
          <div className="space-y-5">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="space-y-4 rounded-2xl border border-[#efeae2] bg-[#faf6ee]/50 p-5"
              >
                <div className="edmb-skeleton h-5 w-48" />
                <div className="edmb-skeleton h-12 w-full rounded-xl" />
                <div className="edmb-skeleton h-24 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </SkeletonContainer>
  );
}

