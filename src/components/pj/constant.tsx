export interface ServiceStatusPJ {
    running_no: number;
    serviceStatus_id: string;
    serviceStatus_name: string;
    serviceStatus_status: number;
}

export const SERVICE_STATUS_PJ: ServiceStatusPJ[] = [
    {
        running_no: 12,
        serviceStatus_id: '00000000-0000-0000-0000-000000000000',
        serviceStatus_name: 'ทั้งหมด',
        serviceStatus_status: 0
    },
    {
        running_no: 1,
        serviceStatus_id: 'D66E88B6-8315-45FE-AD9B-BBE73DC52048',
        serviceStatus_name: 'รอผู้จัดการฝ่ายอนุมัติ',
        serviceStatus_status: 0
    },
    {
        running_no: 2,
        serviceStatus_id: '59241B5A-0BED-4CDB-97D0-8E7CC28177A5',
        serviceStatus_name: 'ผู้จัดการฝ่ายไม่อนุมัติ',
        serviceStatus_status: 0
    },
    {
        running_no: 3,
        serviceStatus_id: '128FA884-AE97-4BA3-A166-2F84B2A69FBD',
        serviceStatus_name: 'รอผู้จัดการฝ่ายอำนวยการอนุมัติ',
        serviceStatus_status: 0
    },
    {
        running_no: 4,
        serviceStatus_id: '0F93B90B-C1F0-412A-9510-BD87F8993079',
        serviceStatus_name: 'ผู้จัดการฝ่ายอำนวยการไม่อนุมัติ',
        serviceStatus_status: 0
    },
    {
        running_no: 5,
        serviceStatus_id: 'CCF909EE-6D9A-40FB-BB2B-B0725B2B52EC',
        serviceStatus_name: 'รอวิศวกรบันทึก BOQ',
        serviceStatus_status: 0
    },
    {
        running_no: 6,
        serviceStatus_id: 'CD54800F-94F2-4065-BFBC-A070794F255D',
        serviceStatus_name: 'รอตรวจสอบ BOQ',
        serviceStatus_status: 0
    },
    {
        running_no: 7,
        serviceStatus_id: '5522B7CF-4269-4273-8951-41A381157BB6',
        serviceStatus_name: 'รอผู้จัดการฝ่ายอำนวยการอนุมัติ BOQ',
        serviceStatus_status: 0
    },
    {
        running_no: 8,
        serviceStatus_id: 'D222B911-6D86-4599-B807-91E135005EBA',
        serviceStatus_name: 'รอ MD อนุมัติ BOQ',
        serviceStatus_status: 0
    },
    {
        running_no: 9,
        serviceStatus_id: '15834871-90F3-42BA-B8A1-82E261E14A06',
        serviceStatus_name: 'อนุมัติ',
        serviceStatus_status: 0
    },
    {
        running_no: 10,
        serviceStatus_id: 'AAE173D0-2C9E-4211-8B58-73B38872783A',
        serviceStatus_name: 'ไม่อนุมัติ',
        serviceStatus_status: 0
    },
    {
        running_no: 11,
        serviceStatus_id: '76A8C2BC-4605-41DA-9929-A6229EF4CE1E',
        serviceStatus_name: 'ยกเลิก',
        serviceStatus_status: 0
    },
    // all ทั้งหมด
   
];

// Helper functions for easier access
export const getServiceStatusById = (id: string): ServiceStatusPJ | undefined => {
    return SERVICE_STATUS_PJ.find(status => status.serviceStatus_id === id);
};

export const getServiceStatusByRunningNo = (runningNo: number): ServiceStatusPJ | undefined => {
    return SERVICE_STATUS_PJ.find(status => status.running_no === runningNo);
};

/**
 * Filter service statuses by IDs
 * @param ids Array of serviceStatus_id to filter
 * @returns Filtered array of ServiceStatusPJ
 */
export const getServiceStatusesByIds = (ids: string[]): ServiceStatusPJ[] => {
    return SERVICE_STATUS_PJ.filter(status => ids.includes(status.serviceStatus_id));
};

/**
 * Filter service statuses by running numbers
 * @param runningNos Array of running_no to filter
 * @returns Filtered array of ServiceStatusPJ
 */
export const getServiceStatusesByRunningNos = (runningNos: number[]): ServiceStatusPJ[] => {
    return SERVICE_STATUS_PJ.filter(status => runningNos.includes(status.running_no));
};

export interface RepairTypePJ {
    running_no: number;
    repair_list_id: string;
    repair_type_id: string;
    repair_list_name: string;
}

export const REPAIR_TYPE_PJ: RepairTypePJ[] = [
    {
        running_no: 1104,
        repair_list_id: 'CEB0F0EB-4314-424F-B0C0-2F4EAB6F1A1D',
        repair_type_id: 'FBDF1076-2424-44AD-95B1-0E0C0F2F6950',
        repair_list_name: 'งานโครงสร้าง',
    },
    {
        running_no: 1105,
        repair_list_id: '5A4F91E0-8C03-4A89-A7FA-9CEE2CF748FA',
        repair_type_id: 'FBDF1076-2424-44AD-95B1-0E0C0F2F6950',
        repair_list_name: 'งานระบบไฟฟ้า',
    },
    {
        running_no: 1106,
        repair_list_id: '8233D787-0115-4F3E-8B89-EE3535754F16',
        repair_type_id: 'FBDF1076-2424-44AD-95B1-0E0C0F2F6950',
        repair_list_name: 'งานระบบประปา',
    },
];

// Helper functions for easier access
export const getRepairTypeById = (id: string): RepairTypePJ | undefined => {
    return REPAIR_TYPE_PJ.find(type => type.repair_list_id === id);
};

export const getRepairTypeByRunningNo = (runningNo: number): RepairTypePJ | undefined => {
    return REPAIR_TYPE_PJ.find(type => type.running_no === runningNo);
};

/**
 * Filter repair types by IDs
 * @param ids Array of repairType_id to filter
 * @returns Filtered array of RepairTypePJ
 */
export const getRepairTypesByIds = (ids: string[]): RepairTypePJ[] => {
    return REPAIR_TYPE_PJ.filter(type => ids.includes(type.repair_list_id));
};

/**
 * Filter repair types by category ID
 * @param categoryId Category ID to filter
 * @returns Filtered array of RepairTypePJ
 */
export const getRepairTypesByCategoryId = (categoryId: string): RepairTypePJ[] => {
    return REPAIR_TYPE_PJ.filter(type => type.repair_type_id === categoryId);
};

/**
 * Filter repair types by running numbers
 * @param runningNos Array of running_no to filter
 * @returns Filtered array of RepairTypePJ
 */
export const getRepairTypesByRunningNos = (runningNos: number[]): RepairTypePJ[] => {
    return REPAIR_TYPE_PJ.filter(type => runningNos.includes(type.running_no));
};



