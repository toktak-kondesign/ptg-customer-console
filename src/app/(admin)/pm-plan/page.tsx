'use client';
import * as React from "react";
import { useState } from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import { useRouter } from 'next/navigation';
import PMPlanCard from '@/components/pmplan/PMPlanCard';

export default function PMPlanPage() {
    const router = useRouter();
    const [showEquipmentList, setShowEquipmentList] = useState(false);
    const [selectedEquipment, setSelectedEquipment] = useState<string | null>(null);

    const handleVehicleClick = (e: React.MouseEvent) => {
        router.push(`/pm-plan/vehicle`);
        // Toggle active class on the element
        const currentTarget = e.currentTarget as HTMLElement;
        currentTarget.classList.toggle('active');
    };
    const handleMachineClick = (e: React.MouseEvent) => {
        router.push(`/pm-plan/machine`);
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
        </div >
    );
}

