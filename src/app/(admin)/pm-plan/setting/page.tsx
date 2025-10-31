'use client';
import * as React from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import { useRouter } from 'next/navigation';
import PMPlanCard from '@/components/pmplan/PMPlanCard';
import PlanCheckDashboard from '@/components/pmplan/PlanCheckDashboard';

export default function PMPlanPage() {
    const router = useRouter();

    const handleVehicleClick = (e: React.MouseEvent) => {
        router.push(`/pm-plan/vehicle/`);
        // Toggle active class on the element
        const currentTarget = e.currentTarget as HTMLElement;
        currentTarget.classList.toggle('active');
    };
    const handleMachineClick = (e: React.MouseEvent) => {
        router.push(`/pm-plan/machine/`);
        // Toggle active class on the element
        const currentTarget = e.currentTarget as HTMLElement;
        currentTarget.classList.toggle('active');
    };


    return (
        <div className="w-full p-4">
            <PageBreadCrumb
                pageTitle="ตั้งค่าข้อมูล"
                pageName={[
                    "วางแผนการบำรุงรักษา",
                    "จัดการแผนบำรุงรักษา"
                ]}
                paths={[
                    '',
                    '/pm-plan',
                    ''
                ]}
            />

            <div className="mt-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6">
                    <PMPlanCard
                        title="เครื่องจักรโรงงาน"
                        imageSrc="/images/machine.svg"
                        imageAlt="Machine"
                        onClick={handleMachineClick}
                    />
                    <PMPlanCard
                        title="ยานพาหนะ"
                        imageSrc="/images/vehicles.svg"
                        imageAlt="Vehicles"
                        onClick={handleVehicleClick}
                    />
                </div>
            </div>
            <div className="mt-6 w-full h-72">
                <PlanCheckDashboard
                    pending={0}
                    closedPerDay={7}
                    stationName="Mobil Station"
                    total={440}
                    data={[
                        { value: 60, label: "รถส่วนบุคคล", color: "#2DC2EE", icon: "/icons/car.svg" },
                        { value: 175, label: "รถเชิงพาณิชย์", color: "#8BC53F", icon: "/icons/bus.svg" },
                        { value: 88, label: "เครื่องจักร", color: "#EC008C", icon: "/icons/machine.svg" },
                        { value: 117, label: "เครื่องจักรโรงงาน", color: "#efcd06", icon: "/icons/factory.svg" },
                    ]}
                />
            </div>
        </div >
    );
}

