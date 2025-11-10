'use client';
import { useEffect, useCallback, useState } from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import { useRouter } from 'next/navigation';
import PMPlanCard from '@/components/pmplan/PMPlanCard';
import PlanCheckDashboard from '@/components/pmplan/PlanCheckDashboard';
import callApi, { API_BASE_URL } from "@/services/api";

export default function PMPlanPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState([]);
    const [totalCount, setTotalCount] = useState(0);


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

    const handleLabelClick = (item: { typeCode: string; label: string }) => {
        router.push(`/pm-plan/setting/listByClassified/${item.typeCode}?label=${encodeURIComponent(item.label)}`);
    };

    const fetchGraphData = useCallback(
        async () => {
            try {
                setLoading(true);
                const response = await callApi<Array<{
                    company_id: string;
                    image_name: string;
                    repair_type_id: string;
                    type_name: string;
                    count: number;
                }>>(`${API_BASE_URL}/v1/pm-plan-setting/dashboard`);

                const colorPalette = ['#2DC2EE', '#8BC53F', '#EC008C', '#A635DAFF', '#0BD3E1FF', '#F79600FF'];
                // Use provided color or get a color from the palette based on index
                // Transform the response to match your component's data structure
                const transformedData = response.map((item, index) => ({

                    company_id: item.company_id,
                    typeCode: item.repair_type_id,
                    label: item.type_name,
                    color: colorPalette[index % colorPalette.length],
                    value: item.count,
                    // Add default color and icon if needed
                    icon: (item.image_name) ? `https://www.${process.env.NEXT_PUBLIC_DOMAIN_PROD}/api/public/uploads/service-type/${item.company_id}/${item.image_name}` : '/images/no-image.png' // Default icon
                }));
                console.log('dashBoard DATA :', transformedData);
                setData(transformedData);
                setTotalCount(transformedData.reduce((sum, item) => sum + item.value, 0));
            } catch (error) {
                console.error('Error fetching dashboard data:', error);
                // Handle error state if needed
            } finally {
                setLoading(false);
            }
        },
        [] // No dependencies needed as we're not using any external values
    );

    useEffect(() => {
        fetchGraphData();
    }, [fetchGraphData]);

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
                    stationName="Mobil Station"
                    total={totalCount}
                    data={data}
                    onLabelClick={handleLabelClick} // Pass click handler
                />
            </div>
            {/* <PlanCheckDashboard
                    stationName="Mobil Station"
                    total={440}
                    data={[
                        { value: 60, typeCode: 'EQ01', label: "ยานพาหนะ ยานยนต์ (รถบริการและรถบรรทุก)", color: "#2DC2EE", icon: "/icons/car.svg" },
                        { value: 175, typeCode: 'EQ02', label: "ยานพาหนะ เครื่องจักรกลหนัก", color: "#8BC53F", icon: "/icons/bus.svg" },
                        { value: 88, typeCode: 'EQ03', label: "เครื่องจักรกล ฝ่ายบริหารการผลิต (เครื่องจักรกล-ไฟฟ้า)", color: "#EC008C", icon: "/icons/machine.svg" },
                    ]}
                    onLabelClick={handleLabelClick} // Pass click handler
                /> */}
        </div>
    );
}
