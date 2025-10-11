'use client';
import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Link from 'next/link';
import callApi, { API_BASE_URL } from '@/services/api';
import { usePermissions } from '@/context/PermissionContext';

export interface Log {
  log_id: number;
  system_id: number;
  module_id: number;
  actions: string;
  message: Message;
  company_id: string;
  user_id: string;
  create_date: string;
  ip_address: string;
  system_name: string;
  module_name: string;
  company_name: string;
  user_prefix_name: string;
  user_firstName_th: string;
  user_lastName_th: string;
  user_name: string;
}

export interface Message {
  length: number;
  prefix_id: string;
  firstName_th: string;
  lastName_th: string;
  firstName_en: string;
  lastName_en: string;
  phone: string;
  email: string;
  company_id: string;
  part_id: string;
  department_id: string;
  subdepartment_id: string;
  positions: string;
  group_id: string;
  hascode: string;
  status: string;
  last_visit_date: string;
  electronic_signature: string;
  password: string;
  username: string;
  create_date: string;
  update_date: string;
  create_by: string;
}

export default function UserAccessLogDetailPage() {
  const { read_p } = usePermissions();
  const params = useParams();
  const router = useRouter();
  const { id } = params;
  const [logData, setLogData] = useState<Log>();
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

  // Load data if in edit mode
  useEffect(() => {
    const fetchLogData = async () => {
      try {
        const responseLogData = await callApi<Log>(
          `${API_BASE_URL}/v1/accesslog/view/${id}`,
          'GET',
        );
        setLogData(responseLogData);
      } catch (error) {
        console.error('Error loading user data:', error);
      }
    };

    fetchLogData();
  }, [id, router]);

  const castActionToThaiText = (actions: string | undefined) => {
    switch (actions) {
      case 'login':
        return 'Login';
      case 'insert':
        return 'เพิ่ม';
      case 'update':
        return 'แก้ไข';
      case 'delete':
        return 'ลบ';
      default:
        return '-'; // Or some default rendering
    }
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="ประวัติการเข้าใช้งาน"
        pageName={['จัดการผู้ใช้งาน', 'ประวัติการเข้าใช้งาน']}
        paths={['', '/access-log']}
      />

      <div className="mt-3 bg-white p-8 rounded-md shadow-md text-sm dark:bg-gray-800 dark:text-white/90">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold">รายละเอียดการเข้าใช้งาน</h2>
          <Link
            href="/access-log"
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md transition-colors inline-flex items-center dark:bg-gray-700 dark:text-white/90 dark:hover:bg-gray-600"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4 mr-2"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z"
                clipRule="evenodd"
              />
            </svg>
            กลับ
          </Link>
        </div>

        <div className="bg-gray-50 border border-gray-100 rounded-md p-6 shadow-sm dark:bg-gray-700 dark:border-gray-600">
          <div className="grid grid-cols-1 gap-6">
            <div>
              <h3 className="font-medium text-gray-700 mb-4 dark:text-white/90 px-2 p-1 rounded-md bg-gray-200 dark:bg-gray-700">
                ข้อมูลการเข้าใช้งาน
              </h3>
              <table className="w-full">
                <tbody>
                  <tr>
                    <td className="py-2 font-medium text-gray-600 dark:text-gray-300 w-1/3">
                      วันที่เข้าใช้งาน:
                    </td>
                    <td className="py-2">{logData?.create_date} น.</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-medium text-gray-600 dark:text-gray-300">
                      ชื่อผู้เข้าใช้งานระบบ:
                    </td>
                    <td className="py-2">{logData?.user_name}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-medium text-gray-600 dark:text-gray-300">หัวข้อ:</td>
                    <td className="py-2">{castActionToThaiText(logData?.actions)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-medium text-gray-600 dark:text-gray-300">ระบบงาน:</td>
                    <td className="py-2">
                      {logData?.actions === 'login' && '-'}
                      {logData?.actions !== 'login' && logData?.system_name}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 font-medium text-gray-600 dark:text-gray-300">เมนู:</td>
                    <td className="py-2">
                      {logData?.actions === 'login' && '-'}
                      {logData?.actions !== 'login' && logData?.module_name}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 font-medium text-gray-600 dark:text-gray-300">
                      IP Address:
                    </td>
                    <td className="py-2">{logData?.ip_address}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div>
              <h3 className="font-medium text-gray-700 mb-4 dark:text-white/90 px-2 p-1 rounded-md bg-gray-200 dark:bg-gray-700">
                รายละเอียดข้อมูลที่ดำเนินการ
              </h3>
              <table className="w-full">
                <tbody>
                  {logData?.message ? (
                    Array.isArray(logData.message) ? (
                      logData.message.map((messageObject, messageIndex) => (
                        <React.Fragment key={messageIndex}>
                          {Object.entries(messageObject).map(([key, value]) => (
                            <tr key={`${messageIndex}-${key}`}>
                              <td className="py-2 font-medium text-gray-600 dark:text-gray-300 w-1/3">
                                {key}
                              </td>
                              <td className="py-2">{String(value)}</td>
                            </tr>
                          ))}
                          {messageIndex < logData.message.length - 1 && (
                            <tr>
                              <td
                                colSpan={2}
                                className="py-1 border-b border-gray-200 dark:border-gray-700"
                              ></td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))
                    ) : (
                      Object.entries(logData.message).map(([key, value]) => (
                        <tr key={key}>
                          <td className="py-2 font-medium text-gray-600 dark:text-gray-300 w-1/3">
                            {key}
                          </td>
                          <td className="py-2">{String(value)}</td>
                        </tr>
                      ))
                    )
                  ) : (
                    <tr>
                      <td colSpan={2}>No message details available.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
