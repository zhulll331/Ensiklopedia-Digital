import { SkeletonAdminModule } from "@/components/Skeletons";

export default function AdminProtectedOverviewLoading() {
  return (
    <SkeletonAdminModule
      variant="overview"
      label="Memuat ringkasan portal admin"
    />
  );
}
