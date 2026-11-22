import { SkeletonAdminModule } from "@/components/Skeletons";

export default function AdminGuruLoading() {
  return (
    <SkeletonAdminModule variant="table" label="Memuat daftar akun guru" />
  );
}
