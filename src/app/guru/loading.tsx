import { SkeletonTeacherPortal } from "@/components/Skeletons";

export default function GuruLoading() {
  return (
    <div className="mx-auto max-w-[75rem] space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <main className="space-y-6 rounded-[24px] border border-[#d6cec1] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="edmb-skeleton h-6 w-48 rounded-full" />
            <div className="edmb-skeleton h-9 w-44 rounded-xl" />
          </div>
          <div className="edmb-skeleton h-11 w-32 rounded-full" />
        </div>
        <SkeletonTeacherPortal />
      </main>
    </div>
  );
}
