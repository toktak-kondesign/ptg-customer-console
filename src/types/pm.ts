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
}