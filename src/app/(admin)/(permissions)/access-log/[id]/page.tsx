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

  // เพิ่ม state สำหรับเก็บสถานะการย่อ/ขยาย
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  // ฟังก์ชันสำหรับ toggle การย่อ/ขยาย
  const toggleExpand = (key: string) => {
    const newExpandedItems = new Set(expandedItems);
    if (newExpandedItems.has(key)) {
      newExpandedItems.delete(key);
    } else {
      newExpandedItems.add(key);
    }
    setExpandedItems(newExpandedItems);
  };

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

  // เพิ่มฟังก์ชันสำหรับ render ค่าที่ซับซ้อน
  const renderComplexValue = (key: string, value: any, parentKey: string = ''): JSX.Element => {
    const uniqueKey = parentKey ? `${parentKey}.${key}` : key;
    const isExpanded = expandedItems.has(uniqueKey);

    // ถ้าเป็น null หรือ undefined
    if (value === null || value === undefined) {
      return <span className="text-gray-400">null</span>;
    }

    // ถ้าเป็น string, number, boolean ธรรมดา
    if (typeof value !== 'object') {
      return <span>{String(value)}</span>;
    }

    // ถ้าเป็น array
    if (Array.isArray(value)) {
      if (value.length === 0) {
        return <span className="text-gray-400">[]</span>;
      }

      return (
        <div className="space-y-2">
          <button
            onClick={() => toggleExpand(uniqueKey)}
            className="flex items-center space-x-2 font-medium text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            <svg
              className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            <span>
              {key} ({value.length} รายการ)
            </span>
          </button>

          {isExpanded && (
            <div className="ml-6 space-y-3 border-l-2 border-gray-200 dark:border-gray-600 pl-4">
              {value.map((item, index) => (
                <div key={index} className="space-y-2">
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    รายการที่ {index + 1}:
                  </div>
                  {typeof item === 'object' && item !== null ? (
                    <div className="ml-2 space-y-1">
                      {Object.entries(item).map(([subKey, subValue]) => {
                        const isComplexSubValue =
                          (typeof subValue === 'object' && subValue !== null) ||
                          (Array.isArray(subValue) &&
                            subValue.length > 0 &&
                            typeof subValue[0] === 'object');

                        if (isComplexSubValue) {
                          return (
                            <div
                              key={subKey}
                              className="border border-gray-200 dark:border-gray-600 rounded-md p-2 bg-gray-50 dark:bg-gray-800"
                            >
                              {renderComplexValue(subKey, subValue, `${uniqueKey}.${index}`)}
                            </div>
                          );
                        }

                        return (
                          <div key={subKey} className="text-sm flex">
                            <span className="font-medium text-gray-600 dark:text-gray-400 w-1/3">
                              {subKey}:
                            </span>
                            <span className="flex-1">{renderSimpleValue(subValue)}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-sm ml-2 text-gray-700 dark:text-gray-300">
                      {String(item)}
                    </div>
                  )}
                  {index < value.length - 1 && (
                    <hr className="border-gray-200 dark:border-gray-600" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // ถ้าเป็น object
    if (typeof value === 'object') {
      const entries = Object.entries(value);
      if (entries.length === 0) {
        return <span className="text-gray-400">{}</span>;
      }

      return (
        <div className="space-y-2">
          <button
            onClick={() => toggleExpand(uniqueKey)}
            className="flex items-center space-x-2 font-medium text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            <svg
              className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            <span>
              {key} ({entries.length} ฟิลด์)
            </span>
          </button>

          {isExpanded && (
            <div className="ml-6 space-y-1 border-l-2 border-gray-200 dark:border-gray-600 pl-4">
              {entries.map(([subKey, subValue]) => {
                const isComplexSubValue =
                  (typeof subValue === 'object' && subValue !== null) ||
                  (Array.isArray(subValue) &&
                    subValue.length > 0 &&
                    typeof subValue[0] === 'object');

                if (isComplexSubValue) {
                  return (
                    <div
                      key={subKey}
                      className="border border-gray-200 dark:border-gray-600 rounded-md p-2 bg-gray-50 dark:bg-gray-800"
                    >
                      {renderComplexValue(subKey, subValue, uniqueKey)}
                    </div>
                  );
                }

                return (
                  <div key={subKey} className="text-sm flex">
                    <span className="font-medium text-gray-600 dark:text-gray-400 w-1/3">
                      {subKey}:
                    </span>
                    <span className="flex-1">{renderSimpleValue(subValue)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    return <span>{String(value)}</span>;
  };

  // ฟังก์ชันช่วยสำหรับค่าธรรมดา
  const renderSimpleValue = (value: any): string => {
    if (value === null || value === undefined) {
      return 'null';
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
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
              <div className="space-y-4">
                {logData?.message ? (
                  Array.isArray(logData.message) ? (
                    logData.message.map((messageObject, messageIndex) => (
                      <div key={messageIndex} className="space-y-3">
                        <div className="font-medium text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-600 pb-2">
                          ข้อมูลชุดที่ {messageIndex + 1}:
                        </div>
                        <div className="space-y-3">
                          {Object.entries(messageObject).map(([key, value]) => {
                            // ตรวจสอบว่าเป็น object หรือ array ที่ซับซ้อน
                            const isComplex =
                              (typeof value === 'object' && value !== null) ||
                              (Array.isArray(value) &&
                                value.length > 0 &&
                                typeof value[0] === 'object');

                            if (isComplex) {
                              return (
                                <div
                                  key={`${messageIndex}-${key}`}
                                  className="border border-gray-200 dark:border-gray-600 rounded-md p-3"
                                >
                                  {renderComplexValue(key, value)}
                                </div>
                              );
                            }

                            return (
                              <div key={`${messageIndex}-${key}`} className="flex">
                                <div className="font-medium text-gray-600 dark:text-gray-300 w-1/3 pr-4">
                                  {key}:
                                </div>
                                <div className="flex-1">{String(value)}</div>
                              </div>
                            );
                          })}
                        </div>
                        {messageIndex < logData.message.length - 1 && (
                          <hr className="border-gray-200 dark:border-gray-700" />
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="space-y-3">
                      {Object.entries(logData.message).map(([key, value]) => {
                        // ตรวจสอบว่าเป็น object หรือ array ที่ซับซ้อน
                        const isComplex =
                          (typeof value === 'object' && value !== null) ||
                          (Array.isArray(value) &&
                            value.length > 0 &&
                            typeof value[0] === 'object');

                        if (isComplex) {
                          return (
                            <div
                              key={key}
                              className="border border-gray-200 dark:border-gray-600 rounded-md p-3"
                            >
                              {renderComplexValue(key, value)}
                            </div>
                          );
                        }

                        return (
                          <div key={key} className="flex">
                            <div className="font-medium text-gray-600 dark:text-gray-300 w-1/3 pr-4">
                              {key}:
                            </div>
                            <div className="flex-1">{String(value)}</div>
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : (
                  <div className="text-gray-400">No message details available.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
