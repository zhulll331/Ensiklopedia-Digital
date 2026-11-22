import { SkeletonAdminModule } from "@/components/Skeletons";

export default function AdminPengaturanLoading() {
  return (
    <SkeletonAdminModule
      variant="settings"
      label="Memuat pengaturan situs allowlist"
    />
  );
}
