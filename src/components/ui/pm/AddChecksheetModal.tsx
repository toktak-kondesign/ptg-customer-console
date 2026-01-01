'use client';
import * as React from "react";
import Image from "next/image";
import { CheckSheetFormData } from "./types";

interface Props {
    show: boolean;
    onClose: () => void;
    editingChecksheetId: number | null;
    formData: CheckSheetFormData;
    setFormData: (value: any | ((prev: any) => any)) => void;
    handleSubmit: (e: React.FormEvent) => void;
    inspectionImagePreview: string | null;
    handleInspectionImageChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    removeInspectionImage: () => void;
    addInspectionItem: () => void;
    updateInspectionItem: (id: string, field: any, value: any) => void;
    removeInspectionItem: (id: string) => void;
    handleInspectionItemPhotoChange: (id: string, file: File | null) => void;
    removeInspectionItemPhoto: (id: string) => void;
    addSparePart: () => void;
    updateSparePart: (id: string, field: any, value: any) => void;
    removeSparePart: (id: string) => void;
    isMainFormValid: () => boolean;
}

const AddChecksheetModal: React.FC<Props> = ({
    show,
    onClose,
    editingChecksheetId,
    formData,
    setFormData,
    handleSubmit,
    inspectionImagePreview,
    handleInspectionImageChange,
    removeInspectionImage,
    addInspectionItem,
    updateInspectionItem,
    removeInspectionItem,
    handleInspectionItemPhotoChange,
    removeInspectionItemPhoto,
    addSparePart,
    updateSparePart,
    removeSparePart,
    isMainFormValid,
}) => {
    if (!show) return null;

    return (
        <div className="fixed inset-0 z-[999999] flex items-start justify-center bg-gray-900/50 backdrop-blur-sm overflow-y-auto">
            <div className="w-full max-w-[98%] min-h-screen bg-white dark:bg-gray-800 p-6 m-4">
                {/* Modal Header */}
                <div className="flex items-center justify-between mb-6 border-b pb-4">
                    <h3 className="text-2xl font-semibold text-gray-900 dark:text-white">
                        {editingChecksheetId ? 'แก้ไขเช็คชีท' : 'เพิ่มเช็คชีทใหม่'}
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

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Row 1: Name and Revision No */}
                    <div className="grid grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                                ชื่อเช็คชีท <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                value={formData.name}
                                onChange={(e) => setFormData((prev: any) => ({ ...prev, name: e.target.value }))}
                                onBlur={(e) => setFormData((prev: any) => ({ ...prev, name: e.target.value.trim() }))}
                                required
                                placeholder="ระบุชื่อเช็คชีท"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                                Revision No. <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                value={formData.revisionNo}
                                onChange={(e) => setFormData((prev: any) => ({ ...prev, revisionNo: e.target.value }))}
                                onBlur={(e) => setFormData((prev: any) => ({ ...prev, revisionNo: e.target.value.trim() }))}
                                required
                                placeholder="ระบุ Revision No."
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                                เลขที่เอกสารควบคุม
                            </label>
                            <input
                                type="text"
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                value={formData.documentNo}
                                onChange={(e) => setFormData((prev: any) => ({ ...prev, documentNo: e.target.value }))}
                                onBlur={(e) => setFormData((prev: any) => ({ ...prev, documentNo: e.target.value.trim() }))}
                                required
                                placeholder="ระบุ เลขที่ควบคุมเอกสาร"
                            />
                        </div>
                    </div>

                    {/* Row 2: Inspection Image */}
                    <div>
                        <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                            ภาพจุดตรวจสอบ
                        </label>
                        {inspectionImagePreview ? (
                            <div className="flex items-start gap-4">
                                <div className="relative">
                                    <Image
                                        src={inspectionImagePreview}
                                        alt="Preview"
                                        width={200}
                                        height={200}
                                        className="rounded-lg border border-gray-300 object-cover"
                                    />
                                    <button
                                        type="button"
                                        onClick={removeInspectionImage}
                                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm text-gray-600 dark:text-gray-400">{formData.inspectionImage?.name}</p>
                                    <button
                                        type="button"
                                        onClick={removeInspectionImage}
                                        className="text-sm text-red-600 hover:text-red-700 mt-2"
                                    >
                                        เปลี่ยนรูปภาพ
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <input
                                    type="file"
                                    accept="image/*"
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                    onChange={handleInspectionImageChange}
                                />
                                <p className="text-xs text-gray-500 mt-1">รองรับเฉพาะไฟล์รูปภาพ (JPG, PNG, GIF)</p>
                            </>
                        )}
                    </div>

                    {/* Row 3: Inspection Items */}
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <div className="flex justify-between items-center mb-4">
                            <label className="block text-base font-semibold text-gray-900 dark:text-white">
                                รายการตรวจสอบ <span className="text-red-500">*</span>
                            </label>
                            <button
                                type="button"
                                onClick={addInspectionItem}
                                className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                เพิ่มรายการตรวจสอบ
                            </button>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse min-w-[1800px]">
                                <thead>
                                    <tr className="bg-gray-100 dark:bg-gray-700">
                                        <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-12">ลำดับ</th>
                                        <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[200px]">จุดที่ต้องการตรวจสอบ</th>
                                        <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[180px]">มาตรฐานการตรวจสอบ</th>
                                        <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[200px]">วิธีการตรวจสอบและเครื่องมือ</th>
                                        <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[180px]">ข้อปฏิบัติเมื่อผิดปกติ</th>
                                        <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-32">ผลการตรวจสอบ</th>
                                        <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[200px]">รูปถ่าย</th>
                                        <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-40">บังคับถ่ายรูป</th>
                                        <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-20">ดำเนินการ</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {formData.inspectionItems.map((item, index) => (
                                        <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                            <td className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-center text-sm text-gray-900 dark:text-white">
                                                {index + 1}
                                            </td>
                                            <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                <input
                                                    type="text"
                                                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                    value={item.point}
                                                    onChange={(e) => updateInspectionItem(item.id, 'point', e.target.value)}
                                                    onBlur={(e) => updateInspectionItem(item.id, 'point', e.target.value.trim())}
                                                    placeholder="ระบุจุดที่ต้องการตรวจสอบ"
                                                />
                                            </td>
                                            <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                <input
                                                    type="text"
                                                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                    value={item.standard}
                                                    onChange={(e) => updateInspectionItem(item.id, 'standard', e.target.value)}
                                                    onBlur={(e) => updateInspectionItem(item.id, 'standard', e.target.value.trim())}
                                                    placeholder="ระบุมาตรฐาน"
                                                />
                                            </td>
                                            <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                <input
                                                    type="text"
                                                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                    value={item.method}
                                                    onChange={(e) => updateInspectionItem(item.id, 'method', e.target.value)}
                                                    onBlur={(e) => updateInspectionItem(item.id, 'method', e.target.value.trim())}
                                                    placeholder="ระบุวิธีการและเครื่องมือ"
                                                />
                                            </td>
                                            <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                <input
                                                    type="text"
                                                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                    value={item.abnormalAction}
                                                    onChange={(e) => updateInspectionItem(item.id, 'abnormalAction', e.target.value)}
                                                    onBlur={(e) => updateInspectionItem(item.id, 'abnormalAction', e.target.value.trim())}
                                                    placeholder="ระบุข้อปฏิบัติ"
                                                />
                                            </td>
                                            <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                <select
                                                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                    value={item.inspectionType}
                                                    onChange={(e) => updateInspectionItem(item.id, 'inspectionType', e.target.value)}
                                                >
                                                    <option value="">เลือก</option>
                                                    <option value="choice">ปกติ/ไม่ปกติ</option>
                                                    <option value="textNote">ระบุค่า</option>
                                                </select>
                                            </td>
                                            <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                {item.photo ? (
                                                    <div className="flex items-center gap-2">
                                                        <div className="relative flex-shrink-0">
                                                            <Image
                                                                src={URL.createObjectURL(item.photo)}
                                                                alt="Photo preview"
                                                                width={60}
                                                                height={60}
                                                                className="rounded border border-gray-300 object-cover"
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() => removeInspectionItemPhoto(item.id)}
                                                                className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600"
                                                            >
                                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                                </svg>
                                                            </button>
                                                        </div>
                                                        <span className="text-xs text-gray-600 dark:text-gray-400 truncate">{item.photo.name}</span>
                                                    </div>
                                                ) : (
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                        onChange={(e) => handleInspectionItemPhotoChange(item.id, e.target.files?.[0] || null)}
                                                    />
                                                )}
                                            </td>
                                            <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                <select
                                                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                    value={item.photoRequired}
                                                    onChange={(e) => updateInspectionItem(item.id, 'photoRequired', e.target.value)}
                                                >
                                                    <option value="ไม่บังคับ">ไม่บังคับ</option>
                                                    <option value="บังคับเฉพาะกรณีไม่ผ่าน">บังคับเฉพาะกรณีไม่ผ่าน</option>
                                                    <option value="บังคับ">บังคับ</option>
                                                </select>
                                            </td>
                                            <td className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-center">
                                                {formData.inspectionItems.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => removeInspectionItem(item.id)}
                                                        className="text-red-600 hover:text-red-700 p-1"
                                                        title="ลบรายการ"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                        </svg>
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Row 4: Spare Parts */}
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <div className="flex justify-between items-center mb-4">
                            <label className="block text-base font-semibold text-gray-900 dark:text-white">
                                อะไหล่ที่ใช้
                            </label>
                            <button
                                type="button"
                                onClick={addSparePart}
                                className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                เพิ่มอะไหล่
                            </button>
                        </div>

                        <div className="space-y-3">
                            {formData.spareParts.map((part) => (
                                <div key={part.id} className="flex items-center gap-3 bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                                    <div className="flex-1">
                                        <label className="block text-xs font-medium mb-1 text-gray-700 dark:text-gray-300">อะไหล่ที่ใช้</label>
                                        <input
                                            type="text"
                                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                            value={part.name}
                                            onChange={(e) => updateSparePart(part.id, 'name', e.target.value)}
                                            onBlur={(e) => updateSparePart(part.id, 'name', e.target.value.trim())}
                                            placeholder="ระบุชื่ออะไหล่"
                                        />
                                    </div>
                                    <div className="w-40">
                                        <label className="block text-xs font-medium mb-1 text-gray-700 dark:text-gray-300">จำนวน</label>
                                        <input
                                            type="number"
                                            min="0"
                                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                            value={part.quantity}
                                            onChange={(e) => updateSparePart(part.id, 'quantity', parseInt(e.target.value) || 0)}
                                            placeholder="0"
                                        />
                                    </div>
                                    {formData.spareParts.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => removeSparePart(part.id)}
                                            className="text-red-600 hover:text-red-700 mt-5"
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Form Actions */}
                    <div className="flex justify-end gap-3 pt-6 border-t border-gray-200 dark:border-gray-700">
                        <button
                            type="submit"
                            disabled={!isMainFormValid()}
                            className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:bg-gray-400 disabled:cursor-not-allowed disabled:hover:bg-gray-400"
                        >
                            {editingChecksheetId ? 'บันทึกการแก้ไข' : 'บันทึกข้อมูล'}
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 font-medium"
                        >
                            ยกเลิก
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddChecksheetModal;
