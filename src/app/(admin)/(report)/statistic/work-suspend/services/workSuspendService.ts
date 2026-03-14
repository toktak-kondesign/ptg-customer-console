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
                staff_id: params.staff_id || "",
                is_suspend_EndDate: params.is_suspend_EndDate ? "1" : "",
            });
            const url = `${API_BASE_URL}/v1/report/work-suspend/day-datatable?${query.toString()}`;
            const response = await callApi<DayDataApiProps>(url, 'GET');
            return response;
        } catch (error) {
            console.error('Error fetching day data:', error);
            throw error;
        }
    }

    static formatDayHourMin(totalMinutes: number): string {
        const days = Math.floor(totalMinutes / (24 * 60));
        const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
        const minutes = Math.floor(totalMinutes % 60);
        const parts: string[] = [];
        if (days > 0) parts.push(`${days} วัน`);
        if (hours > 0) parts.push(`${hours} ชม.`);
        if (minutes > 0) parts.push(`${minutes} น.`);
        return parts.length > 0 ? parts.join(' ') : '0 น.';
    }

    static getMonthlyMockData(year: string = "2569"): MonthlyDataApiProps {
        const thaiMonths = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
            "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
        const equipList = ["เครื่องปรับอากาศ", "ลิฟต์", "ปั๊มน้ำ", "ระบบไฟฟ้า", "ระบบประปา", "หม้อแปลงไฟฟ้า"];
        const data = thaiMonths.map((m, i) => {
            const totalMinutes = Math.floor(Math.random() * 200 * 60 + 20 * 60);
            const avgMinutes = Math.floor(Math.random() * 8 * 60 + 60);
            const stillSuspending = Math.floor(Math.random() * 5);
            return {
                id: String(i + 1),
                rowNum: i + 1,
                month: m,
                year,
                total_tickets: Math.floor(Math.random() * 30) + 5,
                total_suspend_hours: this.formatDayHourMin(totalMinutes),
                avg_suspend_hours: this.formatDayHourMin(avgMinutes),
                most_suspended_equip: equipList[Math.floor(Math.random() * equipList.length)],
                approve_rate: (Math.random() * 30 + 70).toFixed(1) + "%",
                still_suspending: stillSuspending,
            };
        });
        return { total: data.length, perPage: "999", page: "1", data };
    }

    static getYearlyMockData(startYear: string = "2565", endYear: string = "2569"): YearlyDataApiProps {
        const start = parseInt(startYear);
        const end = parseInt(endYear);
        const equipList = ["เครื่องปรับอากาศ", "ลิฟต์", "ปั๊มน้ำ", "ระบบไฟฟ้า"];
        const years: string[] = [];
        for (let y = start; y <= end; y++) {
            years.push(String(y));
        }
        const data = years.map((y, i) => {
            const totalMinutes = Math.floor(Math.random() * 100 * 24 * 60 + 30 * 24 * 60);
            const avgMinutes = Math.floor(Math.random() * 10 * 24 * 60 + 2 * 24 * 60);
            const stillSuspending = Math.floor(Math.random() * 10);
            return {
                id: String(i + 1),
                rowNum: i + 1,
                year: y,
                total_tickets: Math.floor(Math.random() * 300) + 50,
                total_suspend_days: this.formatDayHourMin(totalMinutes),
                avg_suspend_days_per_month: this.formatDayHourMin(avgMinutes),
                most_suspended_equip: equipList[Math.floor(Math.random() * equipList.length)],
                approve_rate: (Math.random() * 20 + 75).toFixed(1) + "%",
                still_suspending: stillSuspending,
            };
        });
        return { total: data.length, perPage: "999", page: "1", data };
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
                staff_id: searchParams.staff_id || '',
                is_suspend_EndDate: searchParams.is_suspend_EndDate ? '1' : '',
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
    static async getEquipments(search: string): Promise<{ id: string; text: string }[]> {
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
    static async getStaffs(search: string): Promise<{ id: string; text: string }[]> {
        try {
            const url = `${API_BASE_URL}/v1/select/staff`;
            const response = await callApi<{ id: string; text: string }[]>(url, 'POST',{
                search: search,
                 length: 20
                });
            return response;
        } catch (error) {
            console.error('Error fetching staffs:', error);
            throw error;
        }

    }
}