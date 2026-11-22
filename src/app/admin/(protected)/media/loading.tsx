import { SkeletonAdminModule } from "@/components/Skeletons";

export default function AdminMediaLoading() {
  return (
    <SkeletonAdminModule
      variant="table"
      label="Memuat media dan karantina"
    />
  );
}
