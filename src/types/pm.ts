export interface CheckupTaskProps {
    id: number;
    type: string;
    date: string;
    checksheetName: string;
    checksheetDescription: string;
    equipmentName: string;
    companyName: string;
    qrCode: string;
    barcode: string;
    department: string;
    departmentId: string | null; // department_id from API
    workOrderNo: string;
    location: string;
    status: 'pending' | 'completed';
    imageUrl: string;
    hasAssignee: boolean; // Whether the task has been assigned
    planId: string; // plan_id from API for assigning task
    assignStatus: number; // assign_status: 1 = returned, 0 = not returned
    assigneeId: string | null; // assignee (running_no) from API
}

export interface RecordingProps {
    checksheet_info: any;
    checksheetList_info: any[];
    [key: string]: any;
}

export interface InspectionProps {
    value: string;
    id: number;
    name: string;
    optionType: string | number; // choice = ปกติ|ไม่ปกติ , textNote = กล่องข้อความ
    isCaptured: string | number; // 1 = บังคับ , 2 = บังคับกรณีไม่ปกติ, 3 = ไม่บังคับ
    status: 'pass' | 'fail' | null;
    standard: string;
    method: string;
    abnormalAction: string;
    imgEquip: string;
    images: string[]; // Array of image URLs
    comment?: string; // ข้อความ comment ต่อข้อ
    // สำหรับ check_results = 3 (ระบุเวลา)
    data_timeStart?: string;
    data_timeEnd?: string;
}

export interface DataCheckSheetNoPlanProps {
    checkpoint_image: string;
    checksheet_description: string;
    checksheet_id: string;
    checksheet_list: CheckSheetListProps[];
    checksheet_name: string;
    checksheet_score: number;
    company_id: string;
    create_by: number;
    create_date: string;
    delete_by: string;
    delete_date: string;
    department_id: string;
    doc_no: string;
    is_delete: number;
    is_use_spare_parts: number;
    part_code: string;
    part_id: string;
    revision_no: string;
    running_no: number;
    update_by: number;
    update_date: string;
}

export interface CheckSheetListProps {
    abnormal_behavior: string;
    check_results: number;
    checkpoint_name: string;
    checksheetList_id: string;
    checksheet_id: string;
    create_by: number;
    create_date: string;
    images: string;
    inspection_methods: string;
    is_require_images: number;
    max_value: string;
    min_value: string;
    running_no: number;
    standards: string;
    update_by: number;
    update_date: string;
}

export interface InspectionItem {
    value: string;
    id: number;
    name: string;
    optionType: string | number; // choice = ปกติ|ไม่ปกติ , textNote = กล่องข้อความ
    isCaptured: string | number; // 1 = บังคับ , 2 = บังคับกรณีไม่ปกติ, 3 = ไม่บังคับ
    status: 'pass' | 'fail' | null;
    standard: string;
    method: string;
    abnormalAction: string;
    imgEquip: string;
    images: string[]; // Array of image URLs
    comment?: string; // ข้อความ comment ต่อข้อ
    // สำหรับ check_results = 3 (ระบุเวลา)
    data_timeStart?: string;
    data_timeEnd?: string;
}