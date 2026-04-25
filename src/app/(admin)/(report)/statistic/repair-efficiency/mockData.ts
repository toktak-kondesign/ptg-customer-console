import { RowData } from "./DataTableRepairEfficiency";

export const mockRepairEfficiencyData: RowData[] = [
    {
        id: 1,
        title: "เครื่องจักรกล ฝ่ายผลิตภัณฑ์คอนกรีตผสมเสร็จ (เครื่องกล-ไฟฟ้า)",
        subRows: [
            {
                type: "PM",
                broughtForward: 10,
                newWork: 12,
                total: 22,
                waitingApprove: 2,
                waitingAssign: 3,
                inProgress: 5,
                suspended: 0,
                returned: 0,
                cancelled: 0,
                outsourced: 0,
                completed: 12,
                carriedForward: 10,
                kpi: 54.55
            },
            {
                type: "การซ่อม",
                broughtForward: 5,
                newWork: 30,
                total: 35,
                waitingApprove: 1,
                waitingAssign: 20,
                inProgress: 2,
                suspended: 0,
                returned: 1,
                cancelled: 0,
                outsourced: 0,
                completed: 11,
                carriedForward: 24,
                kpi: 31.43
            }
        ]
    },
    {
        id: 2,
        title: "เครื่องจักรกล ฝ่ายบริหารการผลิต (เครื่องจักรกล-ไฟฟ้า)",
        subRows: [
            {
                type: "PM",
                broughtForward: 5,
                newWork: 9,
                total: 14,
                waitingApprove: 2,
                waitingAssign: 2,
                inProgress: 7,
                suspended: 1,
                returned: 0,
                cancelled: 0,
                outsourced: 0,
                completed: 2,
                carriedForward: 12,
                kpi: 14.29
            },
            {
                type: "การซ่อม",
                broughtForward: 6,
                newWork: 18,
                total: 24,
                waitingApprove: 1,
                waitingAssign: 9,
                inProgress: 9,
                suspended: 0,
                returned: 0,
                cancelled: 0,
                outsourced: 0,
                completed: 5,
                carriedForward: 19,
                kpi: 20.83
            }
        ]
    },
    {
        id: 3,
        title: "ยานพาหนะ เครื่องจักรกลหนัก",
        subRows: [
            {
                type: "PM",
                broughtForward: 9,
                newWork: 13,
                total: 22,
                waitingApprove: 5,
                waitingAssign: 10,
                inProgress: 2,
                suspended: 0,
                returned: 0,
                cancelled: 0,
                outsourced: 1,
                completed: 4,
                carriedForward: 18,
                kpi: 18.18
            },
            {
                type: "การซ่อม",
                broughtForward: 12,
                newWork: 8,
                total: 20,
                waitingApprove: 0,
                waitingAssign: 5,
                inProgress: 12,
                suspended: 2,
                returned: 0,
                cancelled: 0,
                outsourced: 3,
                completed: 1,
                carriedForward: 19,
                kpi: 5.00
            }
        ]
    }
];
