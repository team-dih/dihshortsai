import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Toaster } from "@/components/ui/sonner";

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <>
      <DashboardLayout>{children}</DashboardLayout>
      <Toaster />
    </>
  );
}
