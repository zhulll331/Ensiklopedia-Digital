import { SkeletonAdminModule } from "@/components/Skeletons";

export default function AdminKontenLoading() {
  return (
    <SkeletonAdminModule
      variant="table"
      label="Memuat daftar konten dan revisi"
    />
  );
}
