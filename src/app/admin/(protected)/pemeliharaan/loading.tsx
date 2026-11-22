import { SkeletonAdminModule } from "@/components/Skeletons";

export default function AdminPemeliharaanLoading() {
  return (
    <SkeletonAdminModule
      variant="settings"
      label="Memuat pemeliharaan, retensi, dan permintaan privasi"
    />
  );
}
