import React from 'react';
import dayjs from 'dayjs';

interface DateOption {
    value: string;
    label: string;
    dateObj: dayjs.Dayjs;
    workId: string;
}

interface WorkRecordsList {
    running_no: number;
    workList_id: string;
    work_id: string;
    cate_id: number;
    progress: number;
    description: string;
    afterWork_image: string;
    work_qty: number;
    units: string;
    create_date: string;
    create_by: any;
    update_date: string;
    update_by: any;
    afterWork_image_array: string[];
}

interface SelectOption {
    id: string;
    text: string;
}

interface EngineerWorkDetailProps {
    selectedWorkDateObj: dayjs.Dayjs | null;
    setSelectedWorkDateObj: (date: dayjs.Dayjs | null) => void;
    engineerDataOptions: DateOption[];
    loadDailyWorkData: () => void;
    dailyWorkImages: string[];
    dailyWorkImagesAfter: string[];
    openLightbox: (index: number) => void;
    workDetail: string;
    workRecordsList?: WorkRecordsList[];
    workCategories?: SelectOption[];
    supplierName?: string;
    preOperationImageArray?: string[];
}

export default function EngineerWorkDetail({
    selectedWorkDateObj,
    setSelectedWorkDateObj,
    engineerDataOptions,
    loadDailyWorkData,
    dailyWorkImages,
    dailyWorkImagesAfter,
    openLightbox,
    workDetail,
    workRecordsList = [],
    workCategories = [],
    supplierName = '',
    preOperationImageArray = [],
}: EngineerWorkDetailProps) {
    // Use preOperationImageArray if provided, otherwise fallback to dailyWorkImages
    const preImages = preOperationImageArray.length > 0 ? preOperationImageArray : dailyWorkImages;
    
    return (
        <div>
            <h4 className="mt-4 mb-0 text-lg font-semibold">รายละเอียดการปฏิบัติงาน</h4>

            <div className="py-1">
                <div className="px-2 py-2 bg-green-50 border border-green-300">
                    <span className="text-base font-bold text-gray-700">บริษัท:</span>
                    <span className="ml-2 text-base font-medium text-gray-900">
                        {supplierName || 'บริษัท ผาทองทุ่งสง จำกัด'}
                    </span>
                </div>
            </div>

            {/* Image Gallery */}
            <div className="mt-6">
                <h5 className="text-md font-semibold mb-3">รูปภาพก่อนการปฏิบัติงาน</h5>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                    {preImages.map((image, index) => (
                        <div
                            key={index}
                            className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-500 cursor-pointer transition-all hover:shadow-lg"
                            onClick={() => openLightbox(index)}
                        >
                            <img
                                src={image}
                                alt={`งานประจำวัน ${index + 1}`}
                                className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 transition-all flex items-center justify-center">
                                <span className="text-white opacity-0 hover:opacity-100 text-2xl">🔍</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            
            {/* Work Records List */}
            {workRecordsList && workRecordsList.length > 0 ? (
                workRecordsList.map((workRecord, recordIndex) => {
                    // Calculate the starting index for the current workRecord's images
                    let currentRecordStartIndex = preImages.length;

                    // Add the count of all AFTER images from previous records (before this recordIndex)
                    for (let i = 0; i < recordIndex; i++) {
                        currentRecordStartIndex +=
                            workRecordsList[i].afterWork_image_array?.length ?? 0;
                    }

                    return (
                        <div key={`workRecord-${recordIndex}`}>
                            <div className="mt-6">
                                <h5 className="text-md font-semibold mb-3 bg-cyan-500 text-white relative after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-[10%] after:h-1.5 after:bg-amber-400">
                                    <div className="w-full flex justify-between items-center px-3 py-2">
                                        <span className="flex-1">
                                            {' '}
                                            หมวดงาน :{' '}
                                            {workCategories.find(
                                                (option) =>
                                                    String(option.id) ===
                                                    String(workRecord.cate_id)
                                            )?.text || 'ไม่ระบุ'}
                                        </span>
                                        <span>
                                            ความคืบหน้า{' '}
                                            <span className="text-4xl relative left-2">
                                                {workRecord.progress}
                                                <span className="text-base">%</span>
                                            </span>
                                        </span>
                                    </div>
                                </h5>
                            </div>

                            <div className="bg-gray-50 p-4 rounded-lg">
                                <h4 className="text-md font-semibold mb-3">รายละเอียดงานที่ทำ</h4>
                                <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                                    {workRecord.description}
                                </p>
                            </div>

                            {/* Image Gallery */}
                            <div className="mt-6">
                                <h5 className="text-md font-semibold mb-3">รูปภาพหลังการปฏิบัติงาน</h5>
                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                                    {workRecord.afterWork_image_array?.map(
                                        (image, imageIndex) => (
                                            <div
                                                key={imageIndex}
                                                className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-500 cursor-pointer transition-all hover:shadow-lg"
                                                onClick={() =>
                                                    openLightbox(
                                                        currentRecordStartIndex + imageIndex
                                                    )
                                                }
                                            >
                                                <img
                                                    src={image}
                                                    alt={`งานประจำวัน ${imageIndex + 1}`}
                                                    className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                                                />
                                                <div className="absolute inset-0 transition-all flex items-center justify-center">
                                                    <span className="text-white opacity-0 hover:opacity-100 text-2xl">
                                                        🔍
                                                    </span>
                                                </div>
                                            </div>
                                        )
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })
            ) : (
                // Fallback to old format if workRecordsList is not available
                <>
                    <div className="mt-6">
                        <h5 className="text-md font-semibold mb-3 bg-cyan-500 text-white relative after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-[10%] after:h-1.5 after:bg-amber-400">
                            <div className="w-full flex justify-between items-center px-3 py-2">
                                <span className="flex-1"> หมวดงาน : งานคอนกรีตผสมเสร็จ</span>
                                <span>
                                    ความคืบหน้า{' '}
                                    <span className="text-4xl relative left-2">
                                        10<span className="text-base">%</span>
                                    </span>
                                </span>
                            </div>
                        </h5>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="text-md font-semibold mb-3">รายละเอียดงานที่ทำ</h4>
                        <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                            {workDetail}
                        </p>
                    </div>

                    {/* Image Gallery */}
                    <div className="mt-6">
                        <h5 className="text-md font-semibold mb-3">รูปภาพหลังการปฏิบัติงาน</h5>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                            {dailyWorkImagesAfter.map((image, index) => (
                                <div
                                    key={index}
                                    className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-500 cursor-pointer transition-all hover:shadow-lg"
                                    onClick={() => openLightbox(preImages.length + index)}
                                >
                                    <img
                                        src={image}
                                        alt={`งานประจำวัน ${index + 1}`}
                                        className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                                    />
                                    <div className="absolute inset-0 transition-all flex items-center justify-center">
                                        <span className="text-white opacity-0 hover:opacity-100 text-2xl">
                                            🔍
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

