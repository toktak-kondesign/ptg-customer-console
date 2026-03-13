import callApi, { API_BASE_URL } from '@/services/api';
import { DayDataApiProps, DayDataProps, FetchDayParams, MonthlyDataApiProps, SearchDayParams, YearlyDataApiProps } from '../types/workSuspend';

export class WorkSuspendService {
    static async fetchDayData(params: FetchDayParams): Promise<DayDataApiProps> {
        try {
            const query = new URLSearchParams({
                page: String(params.page),
                perPage: String(params.perPage),
                order: params.order,
                sort: params.sort,
                search: params.search || "",
                status: params.status || "",
                startDate: params.startDate || "",
                endDate: params.endDate || "",
                repair_type: params.repair_type || "",
                equipment_id: params.equipment_id || "",
                suspend_remark_id: params.suspend_remark_id || "",
            });
            const url = `${API_BASE_URL}/v1/report/work-suspend/day-datatable?${query.toString()}`;
            const response = await callApi<DayDataApiProps>(url, 'GET');
            return response;
        } catch (error) {
            console.error('Error fetching day data:', error);
            throw error;
        }
    }

    static getMonthlyMockData(): MonthlyDataApiProps {
        const thaiMonths = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
            "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
        const equipList = ["เครื่องปรับอากาศ", "ลิฟต์", "ปั๊มน้ำ", "ระบบไฟฟ้า", "ระบบประปา", "หม้อแปลงไฟฟ้า"];
        const data = thaiMonths.map((m, i) => ({
            id: String(i + 1),
            rowNum: i + 1,
            month: m,
            year: "2569",
            total_tickets: Math.floor(Math.random() * 30) + 5,
            total_suspend_hours: (Math.random() * 200 + 20).toFixed(1),
            avg_suspend_hours: (Math.random() * 8 + 1).toFixed(1),
            most_suspended_equip: equipList[Math.floor(Math.random() * equipList.length)],
            approve_rate: (Math.random() * 30 + 70).toFixed(1) + "%",
        }));
        return { total: data.length, perPage: "20", page: "1", data };
    }

    static getYearlyMockData(): YearlyDataApiProps {
        const years = ["2567", "2568", "2569"];
        const equipList = ["เครื่องปรับอากาศ", "ลิฟต์", "ปั๊มน้ำ", "ระบบไฟฟ้า"];
        const data = years.map((y, i) => ({
            id: String(i + 1),
            rowNum: i + 1,
            year: y,
            total_tickets: Math.floor(Math.random() * 300) + 50,
            total_suspend_days: (Math.random() * 100 + 30).toFixed(1),
            avg_suspend_days_per_month: (Math.random() * 10 + 2).toFixed(1),
            most_suspended_equip: equipList[Math.floor(Math.random() * equipList.length)],
            approve_rate: (Math.random() * 20 + 75).toFixed(1) + "%",
            reject_rate: (Math.random() * 10 + 2).toFixed(1) + "%",
        }));
        return { total: data.length, perPage: "20", page: "1", data };
    }
    static async fetchAllDayData(searchParams: SearchDayParams): Promise<DayDataProps[]> {
        try {
            const query = new URLSearchParams({
                page: '1',
                perPage: '999999',
                order: 'ticket_no_assign',
                sort: 'desc',
                search: '',
                status: '',
                startDate: searchParams.startDate || '',
                endDate: searchParams.endDate || '',
                repair_type: searchParams.repair_type || '',
                equipment_id: searchParams.equipment_id || '',
                suspend_remark_id: searchParams.suspend_remark_id || '',
            });
            const url = `${API_BASE_URL}/v1/report/work-suspend/day-datatable?${query.toString()}`;
            const response = await callApi<DayDataApiProps>(url, 'GET');
            return response.data;
        } catch (error) {
            console.error('Error fetching all day data for export:', error);
            throw error;
        }
    }

    static async getrepair_type(search: string): Promise<{ id: string; text: string, is_flagtype: number }[]> {
        try {
            const url = `${API_BASE_URL}/v1/select/repair_type`;

            const response = await callApi<{ id: string; text: string; is_flagtype: number }[]>(
                url,
                'POST',
                {
                    search: search
                }
            );

            return response;
        } catch (error) {
            console.error('Error fetching repair types:', error);
            throw error;
        }
    }
    static async getEquipments(search: string): Promise<{ id: string; text: string}[]> {
        try {
            const url = `${API_BASE_URL}/v1/select/EquipmentsByRepair_list`;

            const response = await callApi<{ id: string; text: string }[]>(
                url,
                'POST',
                {
                    search: search
                }
            );

            return response;
        } catch (error) {
            console.error('Error fetching repair types:', error);
            throw error;
        }
    }
}