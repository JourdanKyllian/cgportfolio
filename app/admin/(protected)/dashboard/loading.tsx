import { AdminGridPageSkeleton } from "@/components/admin/AdminSkeletons";

export default function DashboardLoading() {
  return <AdminGridPageSkeleton variant="media" cards={6} showFilterTabs />;
}
