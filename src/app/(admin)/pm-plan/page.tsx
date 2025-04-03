'use client';
import * as React from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import { ArrowDownIcon, ArrowUpIcon, BoxIconLine, GroupIcon } from "@/icons";
import Badge from "@/components/ui/badge/Badge";
import Image from "next/image";

export default function PMPlanPage() {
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
                    <div className="flex justify-between rounded-2xl border border-gray-100 bg-white p-5 shadow-lg hover:shadow-sm dark:border-gray-800 dark:bg-white/[0.03] md:p-6 transition-all PMPlan_Banner">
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
                </div>
            </div>
        </div >
    );
}

