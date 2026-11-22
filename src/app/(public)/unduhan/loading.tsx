import { SkeletonTableCard } from "@/components/Skeletons";

export default function UnduhanLoading() {
  return <SkeletonTableCard label="Memuat pusat unduhan dokumen" rows={4} />;
}
