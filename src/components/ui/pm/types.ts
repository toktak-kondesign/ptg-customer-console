import { RowData } from '@/components/ui/table/DataTableApi';

export interface CheckSheetData {
    id: number;
    checksheetId: string;
    name: string;
    itemCount: number;
    useSpareParts: boolean;
    createdDate: string;
    createdBy: string;
    updateDate?: string;
    updateBy?: string;
    docNo?: string;
    revisionNo?: string;
    rawData?: any;
}

export interface InspectionItem {
    id: string;
    point: string;
    standard: string;
    method: string;
    abnormalAction: string;
    priority: string;
    inspectionType: string;
    photo: File | null;
    photoRequired: string;
    measurementRequired: string;
}

export interface SparePart {
    id: string;
    name: string;
    quantity: number;
}

export interface CheckSheetFormData {
    name: string;
    revisionNo: string;
    documentNo: string;
    inspectionImage: File | null;
    inspectionItems: InspectionItem[];
    spareParts: SparePart[];
    estimatedTime: {
        hours: string;
        minutes: string;
    };
}

export interface CheckSheetConfig {
    id: string;
    name: string;
    type: string;
    frequency: string;
    notification: string;
    weekdays: string[];
    pmScore: number;
    optionsAlert: any[];
    assignee: string;
    startDate: string;
}

export interface PMPlanData extends RowData {
    id: number;
    reasonClosePlan: string;
    autoAssign: string;
    machineType: string;
    machineName: string;
    machineLocation: string;
    startDate: string;
    checksheetName: string;
    frequency: string;
    alertBefore: string;
    dayOfRound: string;
    createDate: string;
    createBy: string;
    lastModifyDate: string;
    lastModifier: string;
    ckByEquipments_id: string;
    frequency_id: string;
    alert_id: string;
    plan_status_id: number;
    pm_score: string;
    assignee: any;
    close_plan_remark: any;
    part_name: any;
    department_name: any;
    companyName: string;
    pmNo: string;
}

export interface EquipmentSchedule {
    id: string;
    equipCode: string;
    equipmentType: string;
    equip_type_name?: string;
    equipType_code?: string;
    equipment_description?: string;
    equipment_id?: string;
    equipment_vehicle_id?: string;
    equip_type_id?: string;
    location: string;
    selectedMachine: string;
    checksheetDates: { [checksheetId: string]: string };
    checksheetAssignees: { [checksheetId: string]: string };
}
