'use client';
import * as React from "react";
import { useState, useEffect } from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Image from "next/image";
import Button from "@/components/ui/button/Button";
export default function PMPlistPage() {
    const [showGroupModal, setShowGroupModal] = useState(false);
    const [showItemModal, setShowItemModal] = useState(false);
    const [animateGroupModal, setAnimateGroupModal] = useState(false);
    const [animateItemModal, setAnimateItemModal] = useState(false);

    // Add animation effect when modal opens
    useEffect(() => {
        if (showGroupModal) {
            // Slight delay to trigger the animation after modal is rendered
            setTimeout(() => setAnimateGroupModal(true), 10);
        } else {
            setAnimateGroupModal(false);
        }
    }, [showGroupModal]);

    useEffect(() => {
        if (showItemModal) {
            setTimeout(() => setAnimateItemModal(true), 10);
        } else {
            setAnimateItemModal(false);
        }
    }, [showItemModal]);

    const openGroupModal = () => {
        setShowGroupModal(true);
    };

    const openItemModal = () => {
        setShowItemModal(true);
    };

    const closeModals = () => {
        // Trigger animation out first
        setAnimateGroupModal(false);
        setAnimateItemModal(false);

        // Close modal after animation completes with slightly longer delay
        // for smoother exit animation
        setTimeout(() => {
            setShowGroupModal(false);
            setShowItemModal(false);
        }, 350);
    };
    return (
        <>
            <div>
                <PageBreadCrumb
                    pageTitle="จัดการแผนบำรุงรักษา"
                    pageName={['เมนูหลัก', 'วางแผนการบำรุงรักษา']}
                    paths={['', '']}
                />
            </div>
            <div className="mt-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6">
                    {/* <!-- Metric Item Start --> */}
                    <div
                        className="flex justify-between rounded-2xl border border-gray-100 bg-white p-5 shadow-lg hover:shadow-sm dark:border-gray-800 dark:bg-white/[0.03] md:p-6 transition-all PMPlan_Banner cursor-pointer"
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
                </div>

                <div className="mt-6">
                    <div className="bg-white p-8 rounded-xl shadow-lg hover:shadow-sm dark:border-gray-800 dark:bg-white/[0.03]">
                        <h1 className="flex text-lg dark:text-white/90 border-b">
                            <div className="flex-1"><span className="font-medium">วางแผนการบำรุงรักษา </span>:: หมวดยานพาหนะ</div>
                            <Button className="ml-2 -mt-4 mb-2" variant="outline" size="sm">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
                                </svg>
                                ย้อนกลับ
                            </Button>
                        </h1>
                        <h2 className="text-sm dark:text-white/90 mt-2">ประเภทอุปกรณ์ :: EQ01 รถบรรทุก/รถพ่วง</h2>
                        <div className="mt-6">

                            <div>
                                <div className="grid w-full gap-6 md:grid-cols-2">
                                    <button
                                        onClick={openGroupModal}
                                        className="inline-flex items-center justify-between w-full p-5 text-gray-500 bg-white border border-gray-200 rounded-lg cursor-pointer hover:text-gray-600 hover:bg-gray-100 hover:border-blue-600 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-700 dark:hover:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-blue-600"
                                    >
                                        <div className="block">
                                            <div className="w-full text-[11px] text-gray-400">คลิกเพื่อเลือก</div>
                                            <div className="w-full text-base">ตั้งค่าแบบกลุ่ม</div>
                                        </div>
                                        <svg className="w-8 h-8 ms-3 rtl:rotate-180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                                        </svg>
                                    </button>
                                    <button
                                        onClick={openItemModal}
                                        className="inline-flex items-center justify-between w-full p-5 text-gray-500 bg-white border border-gray-200 rounded-lg cursor-pointer hover:text-gray-600 hover:bg-gray-100 hover:border-blue-600 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-700 dark:hover:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-blue-600"
                                    >
                                        <div className="block">
                                            <div className="w-full text-[11px] text-gray-400">คลิกเพื่อเลือก</div>
                                            <div className="w-full text-base">ตั้งค่าเฉพาะรายการ</div>
                                        </div>
                                        <svg className="w-8 h-8 ms-3 rtl:rotate-180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                                        </svg>
                                    </button>
                                </div>

                                {/* Group Modal */}
                                {showGroupModal && (
                                    <div
                                        className="fixed inset-0 z-99999 flex items-center justify-center transition-all duration-350 ease-in-out"
                                        style={{
                                            backgroundColor: '#101828',
                                            opacity: animateGroupModal ? 0.8 : 0,
                                            backdropFilter: animateGroupModal ? 'blur(3px)' : 'blur(0px)'
                                        }}
                                        onClick={closeModals}
                                    >
                                        <div
                                            className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg w-full max-w-md transition-all duration-350 ease-in-out"
                                            style={{
                                                transform: animateGroupModal ? 'scale(1) translateY(0)' : 'scale(0.95) translateY(10px)',
                                                opacity: animateGroupModal ? 1 : 0
                                            }}
                                            onClick={(e) => e.stopPropagation()}>
                                            <div className="flex justify-between items-center mb-4">
                                                <h3 className="text-lg font-medium">ตั้งค่าแบบกลุ่ม</h3>
                                                <button
                                                    onClick={closeModals}
                                                    className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                </button>
                                            </div>
                                            <div className="mb-4">
                                                {/* Modal content for group settings goes here */}
                                                <p>ฟอร์มตั้งค่าแบบกลุ่ม</p>
                                            </div>
                                            <div className="flex justify-end">
                                                <Button
                                                    onClick={closeModals}
                                                    variant="outline"
                                                    className="mr-2"
                                                >
                                                    ยกเลิก
                                                </Button>
                                                <Button>บันทึก</Button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Item Modal */}
                                {showItemModal && (
                                    <div
                                        className="fixed inset-0 z-99999 flex items-center justify-center transition-all duration-350 ease-in-out"
                                        style={{
                                            backgroundColor: '#101828',
                                            opacity: animateItemModal ? 0.8 : 0,
                                            backdropFilter: animateItemModal ? 'blur(3px)' : 'blur(0px)'
                                        }}
                                        onClick={closeModals}
                                    >
                                        <div
                                            className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg w-full max-w-md transition-all duration-350 ease-in-out"
                                            style={{
                                                transform: animateItemModal ? 'scale(1) translateY(0)' : 'scale(0.95) translateY(10px)',
                                                opacity: animateItemModal ? 1 : 0
                                            }}
                                            onClick={(e) => e.stopPropagation()}>
                                            <div className="flex justify-between items-center mb-4">
                                                <h3 className="text-lg font-medium">ตั้งค่าเฉพาะรายการ</h3>
                                                <button
                                                    onClick={closeModals}
                                                    className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                </button>
                                            </div>
                                            <div className="mb-4">
                                                {/* Modal content for item settings goes here */}
                                                <p>ฟอร์มตั้งค่าเฉพาะรายการ</p>
                                            </div>
                                            <div className="flex justify-end">
                                                <Button
                                                    onClick={closeModals}
                                                    variant="outline"
                                                    className="mr-2"
                                                >
                                                    ยกเลิก
                                                </Button>
                                                <Button>บันทึก</Button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}