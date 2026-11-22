import { SkeletonAdminModule } from "@/components/Skeletons";

export default function AdminAuditLoading() {
  return (
    <SkeletonAdminModule
      variant="table"
      label="Memuat log audit portal admin"
    />
  );
}
