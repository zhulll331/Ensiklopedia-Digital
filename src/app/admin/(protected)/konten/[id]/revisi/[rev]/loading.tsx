import { SkeletonAdminModule } from "@/components/Skeletons";

export default function AdminKontenRevisionLoading() {
  return (
    <SkeletonAdminModule
      variant="editor"
      label="Memuat editor revisi konten"
    />
  );
}
