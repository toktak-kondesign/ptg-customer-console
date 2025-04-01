'use client';

import React from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { decryptId } from "@/utils/idEncryption";

export default function UserAccessLogDetailPage() {
    const params = useParams();
    const { id } = params;
    const decryptedId = typeof id === 'string' ? decryptId(id) : '0';

    // Mock data for demonstration
    // In a real application, you would fetch this data based on the ID
    const logData = {
        id: decryptedId,
        access_date: '01/12/2567 11.35 น.',
        user_name: 'นางสาวมัลลิกา ลีบำรุง',
        topic: 'เพิ่ม',
        system_name: 'กำหนดสิทธิ์การเข้าใช้งาน',
        menu_name: 'รายชื่อผู้เข้าใช้งาน',
        ip_address: '58.136.77.135',
        details: {
            user_prename: 'นาย',
            user_name: 'คุปติกร ดำเนิน',
            user_phonenumber: '091-234-5678',
            user_email: 'admin@gmail.com',
            user_groups: 'เจ้าหน้าที่',
            status: 'เปิดใช้งาน'
        }
    };

    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="ประวัติการเข้าใช้งาน"
                pageName={[
                    "กำหนดสิทธิ์การเข้าใช้งาน",
                    "ประวัติการเข้าใช้งาน"
                ]}
                paths={[
                    '',
                    '/access-log'
                ]}
            />

            <div className="mt-3 bg-white p-8 rounded-md shadow-md text-sm dark:bg-gray-800 dark:text-white/90">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-semibold">รายละเอียดการเข้าใช้งาน</h2>
                    <Link href="/access-log"
                        className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md transition-colors inline-flex items-center dark:bg-gray-700 dark:text-white/90 dark:hover:bg-gray-600">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
                        </svg>
                        กลับ
                    </Link>
                </div>

                <div className="bg-gray-50 border border-gray-100 rounded-md p-6 shadow-sm dark:bg-gray-700 dark:border-gray-600">
                    <div className="grid grid-cols-1 gap-6">
                        <div>
                            <h3 className="font-medium text-gray-700 mb-4 dark:text-white/90 px-2 p-1 rounded-md bg-gray-200 dark:bg-gray-700">ข้อมูลการเข้าใช้งาน</h3>
                            <table className="w-full">
                                <tbody>
                                    <tr>
                                        <td className="py-2 font-medium text-gray-600 dark:text-gray-300 w-1/3">วันที่เข้าใช้งาน:</td>
                                        <td className="py-2">{logData.access_date}</td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 font-medium text-gray-600 dark:text-gray-300">ชื่อผู้เข้าใช้งานระบบ:</td>
                                        <td className="py-2">{logData.user_name}</td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 font-medium text-gray-600 dark:text-gray-300">หัวข้อ:</td>
                                        <td className="py-2">{logData.topic}</td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 font-medium text-gray-600 dark:text-gray-300">ระบบงาน:</td>
                                        <td className="py-2">{logData.system_name}</td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 font-medium text-gray-600 dark:text-gray-300">เมนู:</td>
                                        <td className="py-2">{logData.menu_name}</td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 font-medium text-gray-600 dark:text-gray-300">IP Address:</td>
                                        <td className="py-2">{logData.ip_address}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div>
                            <h3 className="font-medium text-gray-700 mb-4 dark:text-white/90 px-2 p-1 rounded-md bg-gray-200 dark:bg-gray-700">รายละเอียดข้อมูลที่ดำเนินการ</h3>
                            <table className="w-full">
                                <tbody>
                                    <tr>
                                        <td className="py-2 font-medium text-gray-600 dark:text-gray-300 w-1/3">คำนำหน้า:</td>
                                        <td className="py-2">{logData.details.user_prename}</td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 font-medium text-gray-600 dark:text-gray-300">ชื่อ-นามสกุล:</td>
                                        <td className="py-2">{logData.details.user_name}</td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 font-medium text-gray-600 dark:text-gray-300">เบอร์โทรศัพท์:</td>
                                        <td className="py-2">{logData.details.user_phonenumber}</td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 font-medium text-gray-600 dark:text-gray-300">อีเมล:</td>
                                        <td className="py-2">{logData.details.user_email}</td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 font-medium text-gray-600 dark:text-gray-300">กลุ่มผู้ใช้งาน:</td>
                                        <td className="py-2">{logData.details.user_groups}</td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 font-medium text-gray-600 dark:text-gray-300">สถานะ:</td>
                                        <td className="py-2">{logData.details.status}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}