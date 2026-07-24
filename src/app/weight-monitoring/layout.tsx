import WeightMonitoringHeader from "@/app/(admin)/weight-monitoring/components/WeightMonitoringHeader";
import WeightMonitoringFooter from "@/app/(admin)/weight-monitoring/components/WeightMonitoringFooter";

export default function WeightMonitoringLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      <WeightMonitoringHeader />
      <main className="flex-1 flex flex-col">{children}</main>
      <WeightMonitoringFooter />
    </div>
  );
}
