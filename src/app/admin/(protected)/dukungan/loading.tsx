import { SkeletonAdminModule } from "@/components/Skeletons";

export default function AdminDukunganLoading() {
  return (
    <SkeletonAdminModule
      variant="table"
      label="Memuat Mode Dukungan data siswa"
    />
  );
}
