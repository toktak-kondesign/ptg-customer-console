import React from 'react';

interface DailyWorkRow {
    id: number;
    name: string;
    wageRate: number;
    activities: number;
    normalStart: string;
    normalEnd: string;
    otStart: string;
    otEnd: string;
    totalWage: number;
    wagePerActivity: number;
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

interface Unit {
    id: string;
    name: string;
    abbr: string;
    type: string;
}

interface DailyWorkTableProps {
    dailyWorkData: DailyWorkRow[];
    setDailyWorkData: React.Dispatch<React.SetStateAction<DailyWorkRow[]>>;
    isViewMode: boolean;
    dailyWorkImages: string[];
    dailyWorkImagesAfter: string[];
    openLightbox: (index: number) => void;
    workDetail: string;
    workRecordsList?: WorkRecordsList[];
    workCategories?: SelectOption[];
    units?: Unit[];
    weather?: {
        value: string;
        label: string;
        bgColor: string;
        textColor: string;
    } | null;
    preOperationImageArray?: string[];
}

export default function DailyWorkTable({
    dailyWorkData,
    setDailyWorkData,
    isViewMode,
    dailyWorkImages,
    dailyWorkImagesAfter,
    openLightbox,
    workDetail,
    workRecordsList = [],
    workCategories = [],
    units = [],
    weather = null,
    preOperationImageArray = [],
}: DailyWorkTableProps) {
    // Use preOperationImageArray if provided, otherwise fallback to dailyWorkImages
    const preImages = preOperationImageArray.length > 0 ? preOperationImageArray : dailyWorkImages;
    
    return (
        <>
            {dailyWorkData.length > 0 && (
                <div className="overflow-x-auto mt-4">
                    <table className="w-full border-collapse border border-gray-400 text-xs">
                        <thead className="bg-gray-100">
                            <tr>
                                <th rowSpan={2} className="border border-gray-400 px-2 py-2">no.</th>
                                <th rowSpan={2} className="border border-gray-400 px-2 py-2">รายชื่อ</th>
                                <th rowSpan={2} className="border border-gray-400 px-2 py-2">ค่าแรง</th>
                                <th colSpan={2} className="border border-gray-400 px-2 py-2">เวลาทำงานปกติ</th>
                                <th colSpan={2} className="border border-gray-400 px-2 py-2">ต่อ OT</th>
                                <th rowSpan={2} className="border border-gray-400 px-2 py-2">จำนวน ชม.</th>
                                <th rowSpan={2} className="border border-gray-400 px-2 py-2">ค่าแรง / กิจกรรม</th>
                            </tr>
                            <tr>
                                <th className="border border-gray-400 px-2 py-1">เวลาเริ่ม</th>
                                <th className="border border-gray-400 px-2 py-1">เวลาสิ้นสุด</th>
                                <th className="border border-gray-400 px-2 py-1">เวลาเริ่ม</th>
                                <th className="border border-gray-400 px-2 py-1">เวลาสิ้นสุด</th>
                            </tr>
                        </thead>
                        <tbody>
                            {dailyWorkData.map((row, index) => (
                                <tr key={row.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                    <td className="border border-gray-400 px-2 py-2 text-center">{index + 1}</td>
                                    <td className="border border-gray-400 px-2 py-2">{row.name}</td>
                                    <td className="border border-gray-400 px-2 py-2 text-center">{row.wageRate}</td>
                                    <td className="border border-gray-400 px-2 py-2 text-center">
                                        {!isViewMode ? (
                                            <input
                                                type="text"
                                                value={row.normalStart}
                                                onChange={(e) => {
                                                    const newData = [...dailyWorkData];
                                                    newData[index].normalStart = e.target.value;
                                                    setDailyWorkData(newData);
                                                }}
                                                className="w-full text-center border border-gray-300 rounded px-1 py-1"
                                                placeholder="8.00"
                                            />
                                        ) : (
                                            row.normalStart
                                        )}
                                    </td>
                                    <td className="border border-gray-400 px-2 py-2 text-center">
                                        {!isViewMode ? (
                                            <input
                                                type="text"
                                                value={row.normalEnd}
                                                onChange={(e) => {
                                                    const newData = [...dailyWorkData];
                                                    newData[index].normalEnd = e.target.value;
                                                    setDailyWorkData(newData);
                                                }}
                                                className="w-full text-center border border-gray-300 rounded px-1 py-1"
                                                placeholder="17.00"
                                            />
                                        ) : (
                                            row.normalEnd
                                        )}
                                    </td>
                                    <td className="border border-gray-400 px-2 py-2 text-center">
                                        {!isViewMode ? (
                                            <input
                                                type="text"
                                                value={row.otStart}
                                                onChange={(e) => {
                                                    const newData = [...dailyWorkData];
                                                    newData[index].otStart = e.target.value;
                                                    setDailyWorkData(newData);
                                                }}
                                                className="w-full text-center border border-gray-300 rounded px-1 py-1"
                                            />
                                        ) : (
                                            row.otStart
                                        )}
                                    </td>
                                    <td className="border border-gray-400 px-2 py-2 text-center">
                                        {!isViewMode ? (
                                            <input
                                                type="text"
                                                value={row.otEnd}
                                                onChange={(e) => {
                                                    const newData = [...dailyWorkData];
                                                    newData[index].otEnd = e.target.value;
                                                    setDailyWorkData(newData);
                                                }}
                                                className="w-full text-center border border-gray-300 rounded px-1 py-1"
                                            />
                                        ) : (
                                            row.otEnd
                                        )}
                                    </td>
                                    <td className="border border-gray-400 px-2 py-2 text-center">
                                        {row.totalWage.toFixed(2)}
                                    </td>
                                    <td className="border border-gray-400 px-2 py-2 text-right">
                                        {row.wagePerActivity.toLocaleString('th-TH')}
                                    </td>
                                </tr>
                            ))}
                            <tr className="bg-gray-200 font-semibold">
                                <td colSpan={8} className="border border-gray-400 px-2 py-2 text-center">รวม</td>
                                <td className="border border-gray-400 px-2 py-2 text-right">
                                    {dailyWorkData.reduce((sum, row) => sum + row.wagePerActivity, 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            )}

            <div>
                <h4 className="mt-4 mb-2 text-lg font-semibold">รายละเอียดการปฏิบัติงาน</h4>
                {/* Image Gallery */}
                <div className="mt-6">
                    <h5 className="text-md font-semibold mb-3">
                        สภาพอากาศ :{' '}
                        {weather ? (
                            <span className={`${weather.bgColor} rounded px-3 py-1`}>
                                {weather.label}
                            </span>
                        ) : (
                            <span className="bg-yellow-300 rounded px-3 py-1">แจ่มใส</span>
                        )}
                    </h5>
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
                                                ปริมาณงาน{' '}
                                                <span className="text-xl relative">
                                                    {workRecord.work_qty}
                                                </span>{' '}
                                                {units.find(
                                                    (option) =>
                                                        String(option.id) ===
                                                        String(workRecord.units)
                                                )?.name || workRecord.units}{' '}
                                                |{' '}
                                                <span className="!text-yellow-200">
                                                    ความคืบหน้า{' '}
                                                    <span className="text-4xl relative left-2">
                                                        {workRecord.progress}
                                                        <span className="text-base">%</span>
                                                    </span>
                                                </span>
                                            </span>
                                        </div>
                                    </h5>
                                </div>

                                <div className="bg-gray-50 p-4 rounded-lg">
                                    <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                                        {workRecord.description}
                                    </p>
                                </div>

                                {/* Image Gallery */}
                                <div className="mt-6">
                                    <h5 className="text-md font-semibold mb-3">
                                        รูปภาพหลังการปฏิบัติงาน
                                    </h5>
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
                            <h5 className="text-md font-semibold mb-3">
                                รูปภาพหลังการปฏิบัติงาน
                            </h5>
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
        </>
    );
}
