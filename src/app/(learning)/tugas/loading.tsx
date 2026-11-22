import { SkeletonStudentTask } from "@/components/Skeletons";

export default function TugasLoading() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-10">
      <main className="glass-surface space-y-6 rounded-[24px] p-6 sm:p-8">
        <div className="space-y-2">
          <div className="edmb-skeleton h-4 w-48 rounded-full" />
          <div className="edmb-skeleton h-9 w-56 rounded-xl" />
        </div>
        <SkeletonStudentTask />
      </main>
    </div>
  );
}
