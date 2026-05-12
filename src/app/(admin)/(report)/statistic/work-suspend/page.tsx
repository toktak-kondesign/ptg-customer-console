'use client';
import { useState } from 'react'
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import TabNavigation from "./components/tabNavigation";
import DayTab from "./components/tabs/day";
import MonthlyTab from "./components/tabs/monthly";
import YearlyTab from "./components/tabs/yearly";
export default function Page() {
    const [activeTab, setActiveTab] = useState('day');
    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="รายงานการพักใบงาน"
                pageName={["รายงานงานซ่อมอาคารและก่อสร้าง", "รายงานการพักใบงาน"]}
                paths={["", ""]}
            />
            <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
                <TabNavigation activeTab={activeTab} setActiveTab={setActiveTab} />
                {activeTab === 'day' && <DayTab />}
                {activeTab === 'month' && <MonthlyTab />}
                {activeTab === 'year' && <YearlyTab />}
            </div>
        </div>
    )
}
