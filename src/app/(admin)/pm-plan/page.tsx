'use client';
import * as React from "react";
import { useState } from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Image from "next/image";
import { useRouter } from 'next/navigation';
import ComponentCard from '@/components/common/ComponentCard';

// Equipment data from the provided image
const equipmentData = [
    { code: 'EQ01', name: 'รถบรรทุก / รถพ่วง' },
    { code: 'EQ02', name: 'ถังยางมะตอย' },
    { code: 'EQ03', name: 'ถังน้ำมันมันเตา' },
    { code: 'EQ04', name: 'ปั๊นจั่นตอกเสาเข็ม' },
    { code: 'EQ05', name: 'รถดั๊มล้อยาง' },
    { code: 'EQ06', name: 'รถเกรด' },
    { code: 'EQ07', name: 'รถดั๊มล้อเหล็ก' },
    { code: 'EQ08', name: 'รถบรรทุกน้ำ' },
    { code: 'EQ09', name: 'รถเจาะหิน' },
    { code: 'EQ10', name: 'รถแทรกเตอร์' },
    { code: 'EQ11', name: 'ออยเลอร์' },
    { code: 'EQ12', name: 'รถบริการ' },
    { code: 'EQ13', name: 'รถโฟคลิฟ' },
    { code: 'EQ14', name: 'แบ็คโฮ' },
    { code: 'EQ15', name: 'รถตัก' },
    { code: 'EQ16', name: 'หัวลาก/ TL' },
    { code: 'EQ17', name: 'หาง / TL' },
    { code: 'EQ18', name: 'รถMix' },
    { code: 'EQ19', name: 'รถปูนผง' },
    { code: 'EQ20', name: 'รถพื้นเรียบ' },
    { code: 'EQ21', name: 'หางบรรทุกปูนผง' },
    { code: 'EQ22', name: 'หางพื้นเรียบ' },
    { code: 'EQ23', name: 'สิบล้อ' },
    { code: 'EQ24', name: 'หางบรรทุกปูนผง' },
    { code: 'EQ26', name: 'รถกล้อ / รถพ่วง' },
    { code: 'EQ27', name: 'รถMix (รถร่วม)' }
];

export default function PMPlanPage() {
    const router = useRouter();
    const [showEquipmentList, setShowEquipmentList] = useState(false);
    const [selectedEquipment, setSelectedEquipment] = useState<string | null>(null);

    const handleFactoryMachineClick = (e: React.MouseEvent) => {
        setShowEquipmentList(!showEquipmentList);

        // Toggle active class on the element
        const currentTarget = e.currentTarget as HTMLElement;
        currentTarget.classList.toggle('active');
    };

    const handleEquipmentClick = (code: string) => {
        setSelectedEquipment(code);
        // Here you can add logic to navigate or show more details about the selected equipment
        console.log(`Selected equipment: ${code}`);
        router.push(`/pm-plan/list`);
    };
    return (
        <div className="w-full p-4">
            <PageBreadCrumb
                pageTitle="วางแผนการบำรุงรักษา"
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
                    {/* <!-- Metric Item Start --> */}
                    <div
                        className="flex justify-between rounded-2xl border border-gray-100 bg-white p-5 shadow-lg hover:shadow-sm dark:border-gray-800 dark:bg-white/[0.03] md:p-6 transition-all PMPlan_Banner cursor-pointer"
                        onClick={handleFactoryMachineClick}
                    >
                        <div className="flex items-center justify-center w-3/12 rounded-xl">
                            <Image src="/images/machine.svg" alt="Machine" width={16} height={16} style={{ width: 'auto', height: '120px' }} className="ml-4" />
                        </div>

                        <div className="flex justify-between mt-5">
                            <div>
                                <span className="text-sm text-gray-500 dark:text-gray-400">
                                    แผนบำรุงรักษา
                                </span>
                                <h4 className="mt-2 font-bold text-gray-800 text-title-sm dark:text-white/90">
                                    เครื่องจักรโรงงาน
                                </h4>
                            </div>

                        </div>
                    </div>
                    {/* <!-- Metric Item End --> */}

                    {/* <!-- Metric Item Start --> */}
                    <div className="flex justify-between rounded-2xl border border-gray-100 bg-white p-5 shadow-lg hover:shadow-sm dark:border-gray-800 dark:bg-white/[0.03] md:p-6 transition-all PMPlan_Banner">
                        <div className="flex items-center justify-center w-3/12 rounded-xl">
                            <Image src="/images/vehicles.svg" alt="vehicles" className="ml-4" width={16} height={16} style={{ width: 'auto', height: '120px' }} />
                        </div>
                        <div className="flex justify-between mt-5">
                            <div>
                                <span className="text-sm text-gray-500 dark:text-gray-400">
                                    แผนบำรุงรักษา
                                </span>
                                <h4 className="mt-2 font-bold text-gray-800 text-title-sm dark:text-white/90">
                                    ยานพาหนะ
                                </h4>
                            </div>
                        </div>
                    </div>
                    {/* <!-- Metric Item End --> */}

                    {showEquipmentList && (
                        <div id="equipmentList" className="col-span-1 sm:col-span-2 mt-4">
                            <ComponentCard title="ประเภทอุปกรณ์">

                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                    {equipmentData.map((item) => (
                                        <div
                                            key={item.code}
                                            className={`flex items-center p-3 rounded-lg border ${selectedEquipment === item.code ? 'bg-blue-50 border-blue-400' : 'border-gray-200 hover:bg-gray-50'} cursor-pointer transition-all`}
                                            onClick={() => handleEquipmentClick(item.code)}
                                        >
                                            <div className="flex-1">
                                                <p className="text-xs text-gray-500 mb-1">{item.code}</p>
                                                <p className="font-medium">{item.name}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </ComponentCard>
                        </div>
                    )}
                </div>
            </div>
        </div >
    );
}

