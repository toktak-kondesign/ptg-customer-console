'use client';

import { EcommerceMetrics } from '@/components/ecommerce/EcommerceMetrics';
import MonthlyTarget from '@/components/ecommerce/MonthlyTarget';
import MonthlySalesChart from '@/components/ecommerce/MonthlySalesChart';
import StatisticsChart from '@/components/ecommerce/StatisticsChart';
import RecentOrders from '@/components/ecommerce/RecentOrders';
import DemographicCard from '@/components/ecommerce/DemographicCard';
import { useAuth } from '@/context/auth/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  
  return (
    <>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold">ยินดีต้อนรับ คุณ {user?.name}</h1>
      </div>

      <div className="grid grid-cols-12 gap-4 md:gap-6">
        <div className="col-span-12 space-y-6 xl:col-span-7">
          <EcommerceMetrics />
          <MonthlySalesChart />
        </div>

        <div className="col-span-12 xl:col-span-5">
          <MonthlyTarget />
        </div>

        <div className="col-span-12">
          <StatisticsChart />
        </div>

        <div className="col-span-12 xl:col-span-5">
          <DemographicCard />
        </div>

        <div className="col-span-12 xl:col-span-7">
          <RecentOrders />
        </div>
      </div>
    </>
  );
}
