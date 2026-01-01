'use client';
import * as React from "react";
import dayjs from 'dayjs';

interface Props {
    show: boolean;
    onClose: () => void;
    selectedCheckSheet: any;
}

const PMPlanDetailsModal: React.FC<Props> = ({ show, onClose, selectedCheckSheet }) => {
    if (!show || !selectedCheckSheet) return null;

    return (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-gray-900/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-[95%] max-h-[90vh] bg-white dark:bg-gray-800 rounded-lg shadow-xl overflow-hidden flex flex-col">
                {/* Modal Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                        รายละเอียดเช็คชีท
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                    </button>
                </div>

                {/* Modal Body */}
                <div className="flex-1 overflow-y-auto px-6 py-4">
                    {/* Checksheet Info */}
                    <div className="mb-4">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                            {selectedCheckSheet.name}
                        </h4>
                        <div className="flex gap-4 text-sm text-gray-600 dark:text-gray-400">
                            <span>จำนวนรายการ: <strong className="text-gray-900 dark:text-white">{selectedCheckSheet.itemCount}</strong></span>
                            <span>สร้างโดย: <strong className="text-gray-900 dark:text-white">{selectedCheckSheet.createdBy}</strong></span>
                            <span>วันที่สร้าง: <strong className="text-gray-900 dark:text-white">
                                {(() => {
                                    if (typeof selectedCheckSheet.createdDate === 'string' && selectedCheckSheet.createdDate.match(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)) {
                                        return selectedCheckSheet.createdDate;
                                    }
                                    try {
                                        let parsedDate = dayjs(selectedCheckSheet.createdDate, 'DD/MM/BBBB HH:mm', true);
                                        if (!parsedDate.isValid()) {
                                            parsedDate = dayjs(selectedCheckSheet.createdDate);
                                        }
                                        if (parsedDate.isValid()) {
                                            return parsedDate.format('DD/MM/BBBB HH:mm');
                                        }
                                    } catch (error) {
                                        console.error('Error parsing date:', error);
                                    }
                                    return selectedCheckSheet.createdDate;
                                })()}
                            </strong></span>
                        </div>
                    </div>

                    {/* Inspection Items Table */}
                    <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr className="bg-gray-100 dark:bg-gray-700">
                                    <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-left min-w-[250px]">
                                        จุดที่ต้องการตรวจสอบ
                                    </th>
                                    <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-left min-w-[200px]">
                                        มาตรฐานการตรวจสอบ
                                    </th>
                                    <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-left min-w-[250px]">
                                        วิธีการตรวจสอบและเครื่องจักร/อุปกรณ์ที่ใช้
                                    </th>
                                    <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-left min-w-[200px]">
                                        ข้อปฏิบัติเมื่อผิดปกติ
                                    </th>
                                    <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-center w-[150px]">
                                        บังคับถ่ายรูป
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {selectedCheckSheet.rawData?.checksheetList && selectedCheckSheet.rawData.checksheetList.length > 0 ? (
                                    selectedCheckSheet.rawData.checksheetList.map((item: any, index: number) => {
                                        const getPhotoRequiredText = (value: number): string => {
                                            if (value === 1) return 'ไม่บังคับ';
                                            if (value === 2) return 'บังคับเฉพาะกรณีไม่ผ่าน';
                                            if (value === 3) return 'บังคับ';
                                            return 'ไม่บังคับ';
                                        };

                                        return (
                                            <tr key={item.checksheetList_id || index} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                                <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                    {item.checkpoint_name || '-'}
                                                </td>
                                                <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                    {item.standards || '-'}
                                                </td>
                                                <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                    {item.inspection_methods || '-'}
                                                </td>
                                                <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                    {item.abnormal_behavior || '-'}
                                                </td>
                                                <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white text-center">
                                                    {getPhotoRequiredText(item.is_require_images || 1)}
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="border border-gray-300 dark:border-gray-600 px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                                            ไม่มีรายการตรวจสอบ
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Additional Info */}
                    {selectedCheckSheet.useSpareParts && (
                        <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                            <p className="text-sm text-blue-800 dark:text-blue-300">
                                <span className="font-semibold">หมายเหตุ:</span> เช็คชีทนี้ใช้อะไหล่ในการบำรุงรักษา
                            </p>
                        </div>
                    )}
                </div>

                {/* Modal Footer */}
                <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium"
                    >
                        ปิด
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PMPlanDetailsModal;
