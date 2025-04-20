'use client';
import * as React from "react";
import { useState } from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Image from "next/image";
import { useRouter } from 'next/navigation';
import ComponentCard from '@/components/common/ComponentCard';
import PlanCheckDashboard from '@/components/pmplan/PlanCheckDashboard';

export default function ListCheckPage() {
    const router = useRouter();
    return (
        <>
            <div className="w-full p-4">
                <PageBreadCrumb
                    pageTitle="ตรวจสอบรายการตามแผน"
                    pageName={[
                        "วางแผนการบำรุงรักษา",
                        "ตรวจสอบรายการตามแผน"
                    ]}
                    paths={[
                        '',
                        '/pm-plan',
                        '/pm-plan/list-check'
                    ]}
                />
            </div>
            <div className="w-full p-4 mt-4">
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
        </>
    );
}