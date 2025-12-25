'use client';
import React, { useState, useEffect, useRef } from 'react';
import dayjs from 'dayjs';
import DailyWorkTable from '@/app/(admin)/(construction)/assign-task/view/step4/[id]/DailyWorkTable';
import EngineerWorkDetail from '@/app/(admin)/(construction)/assign-task/view/step4/[id]/EngineerWorkDetail';

// Import types from the original file
export interface DailyWorkRecord {
    running_no: number;
    work_id: string;
    serviceReq_id: string;
    project_id: number;
    weather: number;
    preOperation_image: string;
    work_type: number;
    work_date: string;
    work_time: any;
    supplier_id: any;
    work_status: number;
    company_id: string;
    create_date: string;
    create_by: number;
    update_date: string;
    update_by: number;
    ticket_no: string;
    supplier_name: string;
    preOperation_image_array: string[];
    Projectinformation: {
        running_no: number;
        project_id: string;
        project_code: string;
        project_name: string;
        address: string;
        province_id: string;
        district_id: string;
        subdistrict_id: string;
        zipcode: string;
        create_date: string;
        create_by: number;
        update_date: string;
        update_by: any;
        is_delete: number;
        delete_date: any;
        delete_by: any;
        company_id: string;
        ref_project_id: any;
    };
    technicians: Technician[];
    workRecordsList: WorkRecordsList[];
}

export interface Technician {
    running_no: number;
    laborWork_id: string;
    work_id: string;
    serviceReq_id: string;
    project_id: number;
    work_date: string;
    staff_id: number;
    start_time: string;
    end_time: string;
    start_ot_time: string;
    end_ot_time: string;
    start_card_time: any;
    end_card_time: any;
    labor_costs: number;
    working_hours: number;
    labor_costs_day: number;
    create_date: string;
    create_by: any;
    update_date: string;
    update_by?: number;
    staff_name: string;
    action_name: string;
}

export interface WorkRecordsList {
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

interface DailyWorkDataOption {
    value: string;
    label: string;
    dateObj: dayjs.Dayjs;
    // workId จาก API /work-id-by-service-req-id เป็น string ที่ต้องมีเสมอ
    workId: string;
}

interface DailyWorkDataItem {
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

interface WorkCategory {
    id: string;
    text: string;
}

interface Unit {
    id: string;
    name: string;
    abbr: string;
    type: string;
}

interface Weather {
    value: string;
    label: string;
    bgColor: string;
    textColor: string;
}

interface DailyWorkSectionProps {
    // Tab state
    activeDailyWorkTab?: 'worker' | 'engineer' | 'safety';
    onTabChange?: (tab: 'worker' | 'engineer' | 'safety') => void;

    // Date selection
    selectedWorkDateObj: dayjs.Dayjs | null;
    setSelectedWorkDateObj: (date: dayjs.Dayjs | null) => void;
    dailyWorkDataOptions: DailyWorkDataOption[];
    engineerDataOptions: DailyWorkDataOption[];

    // Data loading
    loadDailyWorkData: () => void;

    // Daily work data
    dailyWorkRecord: DailyWorkRecord | null;
    dailyWorkData: DailyWorkDataItem[];
    setDailyWorkData: React.Dispatch<React.SetStateAction<DailyWorkDataItem[]>>;

    // View mode
    isViewMode?: boolean;

    // Images
    dailyWorkImages: string[];
    dailyWorkImagesAfter: string[];
    openLightbox: (index: number) => void;

    // Work details
    workDetail: string;
    workRecordsList: WorkRecordsList[];
    workCategories: WorkCategory[];
    units: Unit[];
    weather: Weather | null;
    preOperationImageArray?: string[];
    supplierName?: string;
}

const DailyWorkSection: React.FC<DailyWorkSectionProps> = ({
    activeDailyWorkTab = 'worker',
    onTabChange,
    selectedWorkDateObj,
    setSelectedWorkDateObj,
    dailyWorkDataOptions,
    engineerDataOptions,
    loadDailyWorkData,
    dailyWorkRecord,
    dailyWorkData,
    setDailyWorkData,
    isViewMode = false,
    dailyWorkImages,
    dailyWorkImagesAfter,
    openLightbox,
    workDetail,
    workRecordsList,
    workCategories,
    units,
    weather,
    preOperationImageArray,
    supplierName,
}) => {
    // Internal state for tab if not controlled
    const [internalTab, setInternalTab] = useState<'worker' | 'engineer' | 'safety'>('worker');

    const currentTab = onTabChange ? activeDailyWorkTab : internalTab;
    const setCurrentTab = onTabChange || ((tab: 'worker' | 'engineer' | 'safety') => setInternalTab(tab));

    // Get the appropriate date options based on current tab
    const currentDateOptions = currentTab === 'worker' ? dailyWorkDataOptions : engineerDataOptions;

    // Track if we've already auto-loaded data for each tab (using ref to persist across renders)
    const hasAutoLoadedRef = useRef<{ worker: boolean; engineer: boolean }>({
        worker: false,
        engineer: false,
    });

    // Auto-select first option when component mounts or options change
    useEffect(() => {
        // Get the appropriate options based on current tab
        const options = currentTab === 'worker' ? dailyWorkDataOptions : engineerDataOptions;

        // Check if selectedWorkDateObj matches any option in current tab
        const isSelectedDateInCurrentOptions = selectedWorkDateObj && options.some(
            opt => opt.dateObj.format('YYYY-MM-DD') === selectedWorkDateObj.format('YYYY-MM-DD')
        );

        // Only auto-select if:
        // 1. selectedWorkDateObj is null, OR
        // 2. selectedWorkDateObj doesn't match any option in current tab
        if (selectedWorkDateObj !== null && isSelectedDateInCurrentOptions) {
            return;
        }

        // If there are options available, select the first one
        if (options && options.length > 0) {
            const firstOption = options[0];
            setSelectedWorkDateObj(firstOption.dateObj);
        }
    }, [dailyWorkDataOptions, engineerDataOptions, currentTab, selectedWorkDateObj, setSelectedWorkDateObj]);

    // Reset auto-loaded flag when tab changes
    useEffect(() => {
        const tabKey = currentTab === 'worker' ? 'worker' : 'engineer';
        // Reset auto-loaded flag when switching tabs to allow auto-load for new tab
        hasAutoLoadedRef.current[tabKey] = false;
    }, [currentTab]);

    // Auto-load data when selectedWorkDateObj is set and matches an option
    useEffect(() => {
        // Get the appropriate options based on current tab
        const options = currentTab === 'worker' ? dailyWorkDataOptions : engineerDataOptions;
        const tabKey = currentTab === 'worker' ? 'worker' : 'engineer';

        // Only auto-load if:
        // 1. selectedWorkDateObj is set
        // 2. selectedWorkDateObj matches an option in current tab
        // 3. We haven't already auto-loaded for this tab
        // 4. There are options available
        if (
            selectedWorkDateObj &&
            options &&
            options.length > 0 &&
            options.some(opt => opt.dateObj.format('YYYY-MM-DD') === selectedWorkDateObj.format('YYYY-MM-DD')) &&
            !hasAutoLoadedRef.current[tabKey]
        ) {
            // Mark as auto-loaded for this tab
            hasAutoLoadedRef.current[tabKey] = true;
            // Load data
            loadDailyWorkData();
        }
    }, [selectedWorkDateObj, currentTab, dailyWorkDataOptions, engineerDataOptions, loadDailyWorkData]);

    return (
        <div className="rounded-md border p-4">
            <h2 className="mb-4 text-lg font-semibold -m-4 p-2 bg-gray-200 flex justify-between">
                <span>ส่วนที่ 5 : การปฏิบัติงานประจำวัน</span>
            </h2>

            {/* Tab Navigation */}
            <div className="mt-4 border-b border-gray-200">
                <nav className="flex space-x-4" aria-label="Tabs">
                    <button
                        type="button"
                        onClick={() => setCurrentTab('worker')}
                        className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${currentTab === 'worker'
                            ? 'border-blue-500 text-blue-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                    >
                        การปฏิบัติงานของช่าง
                    </button>
                    <button
                        type="button"
                        onClick={() => setCurrentTab('engineer')}
                        className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${currentTab === 'engineer'
                            ? 'border-blue-500 text-blue-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                    >
                        วิศวกรตรวจงานผู้รับเหมา
                    </button>
                    <button
                        type="button"
                        onClick={() => setCurrentTab('safety')}
                        className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${currentTab === 'safety'
                            ? 'border-blue-500 text-blue-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                    >
                        จป. บันทึกตรวจงาน
                    </button>
                </nav>
            </div>

            {/* Tab Content: Worker */}
            {currentTab === 'worker' && (
                <div className="mt-4 mb-4">
                    <div className="flex items-center gap-4">
                        <label className="text-sm font-medium">เลือกวันที่:</label>
                        <select
                            value={selectedWorkDateObj ? selectedWorkDateObj.format('YYYY-MM-DD') : ''}
                            onChange={(e) => {
                                const selected = dailyWorkDataOptions.find(opt => opt.value === e.target.value);
                                if (selected) {
                                    setSelectedWorkDateObj(selected.dateObj);
                                }
                            }}
                            className="border border-gray-300 rounded px-3 py-2 text-sm hover:border-blue-500 bg-white cursor-pointer"
                        >
                            <option value="">-- เลือกวันที่ --</option>
                            {dailyWorkDataOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={loadDailyWorkData}
                            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 text-sm"
                        >
                            ดึงข้อมูล
                        </button>
                    </div>

                    {dailyWorkRecord && dailyWorkData.length > 0 && (
                        <DailyWorkTable
                            dailyWorkData={dailyWorkData}
                            setDailyWorkData={setDailyWorkData}
                            isViewMode={isViewMode}
                            dailyWorkImages={dailyWorkImages}
                            dailyWorkImagesAfter={dailyWorkImagesAfter}
                            openLightbox={openLightbox}
                            workDetail={workDetail}
                            workRecordsList={workRecordsList}
                            workCategories={workCategories}
                            units={units}
                            weather={weather}
                            preOperationImageArray={preOperationImageArray || dailyWorkRecord.preOperation_image_array}
                        />
                    )}
                </div>
            )}

            {/* Tab Content: Engineer */}
            {currentTab === 'engineer' && (
                <div className="mt-4 mb-4">
                    <div className="flex items-center gap-4">
                        <label className="text-sm font-medium">เลือกวันที่:</label>
                        <select
                            value={selectedWorkDateObj ? selectedWorkDateObj.format('YYYY-MM-DD') : ''}
                            onChange={(e) => {
                                const selected = engineerDataOptions.find(opt => opt.value === e.target.value);
                                if (selected) {
                                    setSelectedWorkDateObj(selected.dateObj);
                                }
                            }}
                            className="border border-gray-300 rounded px-3 py-2 text-sm hover:border-blue-500 bg-white cursor-pointer"
                        >
                            <option value="">-- เลือกวันที่ --</option>
                            {engineerDataOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={loadDailyWorkData}
                            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 text-sm"
                        >
                            ดึงข้อมูล
                        </button>
                    </div>

                    {dailyWorkRecord && (
                        <EngineerWorkDetail
                            selectedWorkDateObj={selectedWorkDateObj}
                            setSelectedWorkDateObj={setSelectedWorkDateObj}
                            engineerDataOptions={engineerDataOptions}
                            loadDailyWorkData={loadDailyWorkData}
                            dailyWorkImages={dailyWorkImages}
                            dailyWorkImagesAfter={dailyWorkImagesAfter}
                            openLightbox={openLightbox}
                            workDetail={workDetail}
                            workRecordsList={workRecordsList}
                            workCategories={workCategories}
                            supplierName={supplierName || dailyWorkRecord.supplier_name}
                            preOperationImageArray={preOperationImageArray || dailyWorkRecord.preOperation_image_array}
                        />
                    )}
                </div>
            )}

            {/* Tab Content: Safety */}
            {currentTab === 'safety' && (
                <div className="mt-4 mb-4">
                    <div className="bg-gray-50 p-8 rounded-lg text-center">
                        <p className="text-gray-500">เนื้อหาส่วน &ldquo;จป. บันทึกตรวจงาน&rdquo; จะแสดงที่นี่</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DailyWorkSection;

