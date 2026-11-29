'use client';
import * as React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Label from '@/components/form/Label';
import Button from '@/components/ui/button/Button';
import Select2 from '@/components/ui/select/Select2';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';
import { Input, Select } from 'antd';
const { TextArea } = Input;
import Image from 'next/image';
import Swal, { SweetAlertResult } from 'sweetalert2';
import callApi from '@/services/api';
import RepairServiceFormModal from '@/app/(admin)/(maintenance-installation)/repair-service-waiting/RepairServiceFormModal';
import DatePickerCalendar from '@/components/calendar/DatePickerCalendar';
// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

// Helper function to decode HTML entities
const decodeHtmlEntities = (text: string | null | undefined): string => {
  if (!text) return '';

  // Check if we're in browser environment
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    // Fallback for server-side: use simple string replacement
    return text
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ');
  }

  const textarea = document.createElement('textarea');
  textarea.innerHTML = text;
  return textarea.value;
};

interface CheckupTask {
  id: number;
  type: string;
  date: string;
  checksheetName: string;
  checksheetDescription: string;
  equipmentName: string;
  companyName: string;
  empCode: string;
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

interface InspectionItem {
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

export type PMPlanCheckupPageProps = {
  pageTitle?: string;
  pageSlug?: string;
};

export function PMPlanCheckupPage({
  pageTitle = 'งานตรวจเช็ควันนี้',
  pageSlug = 'checkup-today',
}: PMPlanCheckupPageProps) {
  // View mode state
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // ค่าที่พิมพ์ในช่อง (ยังไม่กรองจนกว่ากดค้นหา)
  const [inputSearchEquipment, setInputSearchEquipment] = useState('');
  const [inputFilterAssignee, setInputFilterAssignee] = useState('');
  // ค่าที่ใช้กรองจริง (อัปเดตเมื่อกดปุ่ม "ค้นหา")
  const [searchEquipment, setSearchEquipment] = useState('');
  const [filterAssignee, setFilterAssignee] = useState<string>('');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<CheckupTask | null>(null);
  const [modalStep, setModalStep] = useState<'inspection' | 'summary'>('inspection');
  const [summaryText, setSummaryText] = useState('');
  const [additionalPdfFile, setAdditionalPdfFile] = useState<File | null>(null);
  const [selectedRepairPlanId, setSelectedRepairPlanId] = useState<string | null>(null);
  const [selectedRepairPdfFile, setSelectedRepairPdfFile] = useState<File | null>(null);
  const [workingHours, setWorkingHours] = useState('');
  const [currentMileage, setCurrentMileage] = useState('');
  const [dateRefuel, setDateRefuel] = useState('');
  const [amountOfFuel, setAmountOfFuel] = useState('');
  // Lightbox state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  // Assign work modal state
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedTaskForAssign, setSelectedTaskForAssign] = useState<CheckupTask | null>(null);
  const [selectedAssignee, setSelectedAssignee] = useState<string | number>('');

  // Return work modal state
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [selectedTaskForReturn, setSelectedTaskForReturn] = useState<CheckupTask | null>(null);
  const [returnReason, setReturnReason] = useState<string>('');

  // Assignees data from API
  const [assignees, setAssignees] = useState<
    Array<{ id: string; name: string; running_no: number; emp_code?: string }>
  >([]);
  const [isLoadingAssignees, setIsLoadingAssignees] = useState(false);

  // Data from API for recording modal
  const [recordingData, setRecordingData] = useState<{
    checksheet_info?: any;
    checksheetList_info?: any[];
    [key: string]: any;
  } | null>(null);

  // Mock data for today's tasks
  // const [tasks] = useState<CheckupTask[]>([
  //     {
  //         id: 1,
  //         type: 'PM',
  //         date: dayjs().format('DD ต.ค. BBBB'),
  //         checksheetName: 'FM-MT-04 Rev.01 โรงโม่ 1 (รายวัน)',
  //         equipmentName: 'อุปกรณ์ : 3GrizzlyfeederWVF4F*16F45คิว30HP970RPM',
  //         companyName: 'รอมอบหมาย',
  //         qrCode: 'MT630600070',
  //         barcode: '0002030928',
  //         department: '-',
  //         workOrderNo: 'PM_29/10/2025_0008',
  //         location: 'โรงโม่ 1',
  //         status: 'completed',
  //         imageUrl: '/images/pm-plan/images/img_test003.jpg'
  //     },
  //     {
  //         id: 2,
  //         type: 'PM',
  //         date: dayjs().format('DD ต.ค. BBBB'),
  //         checksheetName: 'FM-MT-04 Rev.01 Motor (ทุก 7 วัน)',
  //         equipmentName: 'อุปกรณ์ : 3GrizzlyfeederWVF4F*16F45คิว30HP970RPM',
  //         companyName: 'นาย สมชาย สมสิงห์',
  //         qrCode: 'MT630600071',
  //         barcode: '0002030929',
  //         department: 'แผนกซ่อมบำรุง',
  //         workOrderNo: 'PM_29/10/2025_0009',
  //         location: 'โรงโม่ 2',
  //         status: 'pending',
  //         imageUrl: '/images/pm-plan/images/img_test003.jpg'
  //     },
  //     {
  //         id: 3,
  //         type: 'PM',
  //         date: dayjs().format('DD ต.ค. BBBB'),
  //         checksheetName: 'PM เครื่องจักรโซ่ลำเลียง (ทุก 2 เดือน)',
  //         equipmentName: 'อุปกรณ์ : MT 3GrizzlyfeederWVF4F*16F45คิว30HP970RPM',
  //         companyName: 'นาย สมชาย สมสิงห์',
  //         qrCode: 'MT630600072',
  //         barcode: '0002030930',
  //         department: 'แผนกผลิต',
  //         workOrderNo: 'PM_29/10/2025_0010',
  //         location: 'โรงโม่ 3',
  //         status: 'pending',
  //         imageUrl: '/images/pm-plan/images/img_test003.jpg'
  //     }
  // ]);

  // Loading state
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Tasks data from API
  const [tasks, setTasks] = useState<CheckupTask[]>([]);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage] = useState(20);
  const [hasMore, setHasMore] = useState(true);
  const [total, setTotal] = useState(0);

  // Refs for scroll handler to avoid dependency issues
  const hasMoreRef = useRef(true);
  const isLoadingMoreRef = useRef(false);
  const currentPageRef = useRef(1);

  // Fetch today's checkup tasks from API (ส่ง search, assignee ไปที่ API)
  const fetchTodayTasks = async (
    page: number = 1,
    append: boolean = false,
    searchOverride?: string,
    assigneeIdOverride?: string,
  ) => {
    if (append) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
    }
    try {
      // Get current date in YYYY-MM-DD format
      const currentDate = dayjs().format('YYYY-MM-DD');

      // Build query parameters
      const queryParams = new URLSearchParams({
        is_check_sheet_by_equipments: '1',
        plan_status_id: '1',
        pm_status_id: '1',
        plan_date: currentDate,
        page: page.toString(),
        perPage: perPage.toString(),
      });

      // Add assign_status=1 for waiting-assign page
      if (pageSlug === 'waiting-assign') {
        queryParams.append('assign_status', '1');
      }

      // ส่ง search และ assignee สำหรับค้นหา (ใช้ค่าที่ส่งมา หรือจาก state)
      const searchParam = searchOverride !== undefined ? searchOverride : searchEquipment;
      const assigneeParam = assigneeIdOverride !== undefined ? assigneeIdOverride : filterAssignee;
      if (searchParam.trim()) queryParams.append('search', searchParam.trim());
      if (assigneeParam.trim()) queryParams.append('assignee', assigneeParam.trim());

      queryParams.append('page_display', 'checkup-today')

      const response = await callApi<{
        total?: number;
        perPage?: number | null;
        page?: number | null;
        lastPage?: number | null;
        data?: Array<{
          running_no?: number;
          plan_id?: string;
          ckByEquipments_id?: string;
          pm_no?: string;
          equipType_id?: string;
          equipType_code?: string;
          EquipID?: string;
          EquipDescription?: string;
          xVehicleID_c?: string;
          plan_date?: string;
          checksheet_id?: string;
          checksheet_name?: string;
          checksheet_description?: string;
          frequency_id?: number;
          frequency_num_days?: number;
          department_id?: string | null;
          department_name?: string | null;
          company_id?: string;
          pm_status_id?: number;
          plan_status_id?: number;
          assignee?: string | null;
          assignee_name?: string;
          emp_code?: string;
          assignee_emp_code?: string;
          recorder?: string | null;
          operator?: string | null;
          locName?: string | null;
          qty_normal?: number;
          qty_abnormal?: number;
          qty_na?: number;
          qty_all?: number;
          checkup_date?: string | null;
          create_date?: string | null;
          create_by?: number;
          create_by_name?: string;
          update_date?: string | null;
          update_by?: number;
          remark?: string | null;
          assign_status?: number;
        }>;
      }>(`/v1/maintenance-plan/list-check-sheet-today?${queryParams.toString()}`, 'GET');

      if (response && response.data && Array.isArray(response.data)) {
        // Transform API response to CheckupTask format
        const transformedTasks: CheckupTask[] = response.data.map((item, index) => {
          // Parse plan_date (format: "12/11/2568 00:00" - Buddhist era)
          let formattedDate = dayjs().format('DD MMM BBBB');
          if (item.plan_date) {
            try {
              // Handle Buddhist era date format "DD/MM/BBBB HH:mm"
              const dateParts = item.plan_date.split(' ');
              if (dateParts.length > 0) {
                const dateStr = dateParts[0]; // "12/11/2568"
                const [day, month, year] = dateStr.split('/');
                // Use Buddhist era format directly with dayjs
                // Format: YYYY-MM-DD for dayjs, but we need to convert Buddhist year
                const buddhistYear = parseInt(year);
                const christianYear = buddhistYear - 543;
                const dateObj = dayjs(
                  `${christianYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`,
                );
                formattedDate = dateObj.format('DD MMM BBBB');
              }
            } catch (error) {
              console.error('Error parsing date:', error);
              formattedDate = dayjs().format('DD MMM BBBB');
            }
          }

          // Build equipment name from EquipID and EquipDescription
          let equipmentName = '-';
          if (item.EquipID || item.EquipDescription) {
            const parts = [];
            if (item.EquipID) parts.push(decodeHtmlEntities(item.EquipID));
            if (item.EquipDescription) parts.push(decodeHtmlEntities(item.EquipDescription));
            equipmentName = `อุปกรณ์ : ${parts.join(' - ')}`;
          }

          // Generate work order number from pm_no and plan_date if available
          let workOrderNo = '-';
          if (item.pm_no) {
            workOrderNo = item.pm_no;
          } else if (item.plan_date) {
            const dateParts = item.plan_date.split(' ');
            if (dateParts.length > 0) {
              const dateStr = dateParts[0].replace(/\//g, '_');
              workOrderNo = `PM_${dateStr}_${String(item.running_no || index + 1).padStart(
                4,
                '0',
              )}`;
            }
          }

          // Check if assignee exists (not null, not undefined, not empty string, and not 0)
          const hasAssignee =
            item.assignee !== null &&
            item.assignee !== undefined &&
            item.assignee !== '' &&
            Number(item.assignee) !== 0;

          return {
            id: item.running_no || index + 1,
            type: 'PM',
            date: formattedDate,
            checksheetName: decodeHtmlEntities(item.checksheet_name) || '-',
            checksheetDescription: decodeHtmlEntities(item.checksheet_description) || '-',
            equipmentName: equipmentName,
            empCode: item.assignee_emp_code || "",
            companyName: hasAssignee ? decodeHtmlEntities(item.assignee_name) || 'รอมอบหมาย' : 'รอมอบหมาย',
            qrCode: decodeHtmlEntities(item.EquipID) || '-',
            barcode: item.equipType_code || '-',
            department: decodeHtmlEntities(item.department_name) || '-',
            departmentId: item.department_id || null,
            workOrderNo: workOrderNo,
            location: decodeHtmlEntities(item.locName) || '-',
            status: item.plan_status_id === 1 ? 'completed' : 'pending',
            imageUrl: '/images/pm-plan/images/img_test003.jpg', // Default image since API doesn't provide image_url
            hasAssignee: hasAssignee,
            planId: item.plan_id || '',
            assignStatus: item.assign_status || 0,
            assigneeId: item.assignee || null,
          };
        });

        if (append) {
          setTasks(prev => [...prev, ...transformedTasks]);
        } else {
          setTasks(transformedTasks);
        }

        // Update pagination state
        setTotal(response.total || 0);
        const responsePage = response.page != null ? Number(response.page) : page;
        const responseLastPage = response.lastPage != null ? Number(response.lastPage) : Math.ceil((response.total || 0) / perPage);
        setCurrentPage(responsePage);
        currentPageRef.current = responsePage;
        const hasMoreValue = responsePage < responseLastPage;
        setHasMore(hasMoreValue);
        hasMoreRef.current = hasMoreValue;
      } else {
        console.error('API response error: Invalid data structure');
        if (!append) {
          setTasks([]);
        }
        setHasMore(false);
        hasMoreRef.current = false;
      }
    } catch (error: any) {
      console.error('Error fetching today tasks:', error);
      if (!append) {
        // Show error message to user only on initial load
        Swal.fire({
          title: 'เกิดข้อผิดพลาด',
          text: `ไม่สามารถโหลดข้อมูล${pageTitle}ได้`,
          icon: 'error',
          confirmButtonText: 'ตกลง',
        });
        setTasks([]);
      }
      setHasMore(false);
      hasMoreRef.current = false;
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
      isLoadingMoreRef.current = false;
    }
  };

  // Fetch assignees from API
  const fetchAssignees = async () => {
    try {
      // Get part_id from localStorage
      if (typeof window === 'undefined') return;

      const userStr = localStorage.getItem('user');
      if (!userStr) {
        console.error('User data not found in localStorage');
        return;
      }

      const user = JSON.parse(userStr);
      const partId = user?.part_id;

      if (!partId) {
        console.error('part_id not found in user data');
        return;
      }

      setIsLoadingAssignees(true);
      const response = await callApi<
        | Array<{
          id?: string;
          text?: string;
          running_no?: number;
          user_id?: string;
          user_name?: string;
          name?: string;
          emp_code?: string;
          [key: string]: any;
        }>
        | {
          data?: Array<{
            id?: string;
            text?: string;
            running_no?: number;
            user_id?: string;
            user_name?: string;
            name?: string;
            [key: string]: any;
          }>;
        }
      >(`/v1/users/user-in-company-and-parent?company_id=${user?.company_id}`, 'GET');
      // >(`/v1/select/userCompanyLoginByPartId?part_id=${partId}`, 'GET');

      // Handle both array response and object with data property
      let dataArray: Array<any> = [];
      if (Array.isArray(response)) {
        dataArray = response;
      } else if (response && response.data && Array.isArray(response.data)) {
        dataArray = response.data;
      }

      if (dataArray.length > 0) {

        const transformedAssignees = dataArray
          .map((item) => ({
            id: item.running_no || item.running_no || '',
            name: `${item.firstName_th} ${item.lastName_th}`,
            running_no: item.running_no || 0,
            emp_code: item.empCode || "",
          }))
          .filter((item) => item.id && item.name.trim() !== '' && item.running_no > 0); // Filter out items without id, empty name, or invalid running_no

        setAssignees(transformedAssignees);
      } else {
        console.error('API response error: Invalid data structure or empty response');
        setAssignees([]);
      }
    } catch (error: any) {
      console.error('Error fetching assignees:', error);
      setAssignees([]);
    } finally {
      setIsLoadingAssignees(false);
    }
  };

  // Fetch assignees on initial load for dropdown filter
  useEffect(() => {
    fetchAssignees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Helper function to check if "เริ่มบันทึก" button should be shown
  const shouldShowStartRecordingButton = (task: CheckupTask): boolean => {
    if (typeof window === 'undefined') return false;
    try {
      const userStr = localStorage.getItem('user');
      if (!userStr) return false;

      const user = JSON.parse(userStr);
      const groupLevel = user?.group_level;
      const userRunningNo = user?.running_no;
      const userPartId = user?.part_id;
      const userDepartmentId = user?.department_id;

      // เงื่อนไข 2: เห็นเฉพาะที่ตัวเองได้รับมอบหมาย (ดู running_no)
      // ถ้า running_no จาก localStorage ตรงกับ task.assigneeId (running_no จาก API) = ได้รับมอบหมายแล้ว
      // ไม่ต้องเช็ค group_level
      if (userRunningNo !== undefined && userRunningNo !== null && task.assigneeId && String(userRunningNo) === String(task.assigneeId)) {
        return true; // ได้รับมอบหมายแล้ว แสดงปุ่ม
      }

      // เงื่อนไขพิเศษ: ถ้ายังไม่มีผู้รับผิดชอบ ให้แสดงปุ่มเริ่มบันทึก (ตามที่ขอ)
      if (!task.hasAssignee) {
        return true;
      }

      // เงื่อนไข 3: ดูว่า part_id จาก localStorage ถ้าตรงกับ card แล้ว ยังไม่ได้รับมอบหมาย
      // ถ้า part_id ตรงกับ task.planId และยังไม่ได้รับมอบหมาย (!task.hasAssignee)
      // ไม่ต้องเช็ค group_level
      if (userPartId && task.planId && userPartId === task.planId && !task.hasAssignee) {
        return true; // part_id ตรงกันและยังไม่ได้รับมอบหมาย แสดงปุ่ม
      }

      // เงื่อนไข 4: เห็นทั้งหมดของฝ่ายตัวเอง (ดู department_id)
      // ถ้า department_id จาก localStorage ตรงกับ task.departmentId
      // ไม่ต้องเช็ค group_level
      if (userDepartmentId && task.departmentId && userDepartmentId === task.departmentId) {
        return true; // ฝ่ายเดียวกัน แสดงปุ่ม
      }

      // เงื่อนไข 1: ต้องเป็น group_level 2, 5, หรือ 7 (สำหรับกรณีอื่นๆ)
      if (groupLevel === 2 || groupLevel === 5 || groupLevel === 7) {
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error checking start recording button condition:', error);
      return false;
    }
  };

  // Helper function to check if "มอบหมายงาน" button should be shown
  const shouldShowAssignButton = (): boolean => {
    if (typeof window === 'undefined') return false;
    try {
      const userStr = localStorage.getItem('user');
      if (!userStr) return false;

      const user = JSON.parse(userStr);
      const groupLevel = user?.group_level;

      // Check if group_level is 2, 5, or 7
      return groupLevel === 2 || groupLevel === 5 || groupLevel === 7;
    } catch (error) {
      console.error('Error checking assign button condition:', error);
      return false;
    }
  };

  // Load more function
  const loadMore = useCallback(async () => {
    if (isLoadingMoreRef.current || !hasMoreRef.current) return;

    isLoadingMoreRef.current = true;
    const nextPage = Number(currentPageRef.current) + 1;
    await fetchTodayTasks(nextPage, true);
  }, []);

  // Scroll event handler for infinite scroll
  useEffect(() => {
    const handleScroll = () => {
      // Check if scrolled near bottom (within 200px)
      if (
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 200
      ) {
        loadMore();
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [loadMore]);

  // Fetch data on component mount
  useEffect(() => {
    setCurrentPage(1);
    currentPageRef.current = 1;
    setHasMore(true);
    hasMoreRef.current = true;
    fetchTodayTasks(1, false);
    fetchAssignees();
  }, []);

  const handleCardClick = (taskId: number) => {
    console.log('Card clicked:', taskId);
    // TODO: Navigate to task details or start checkup
  };

  const handleStartRecording = async (task: CheckupTask) => {
    if (!task.planId) {
      Swal.fire({
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่พบข้อมูล plan_id',
        icon: 'error',
        confirmButtonText: 'ตกลง',
      });
      return;
    }

    try {
      // ดึงข้อมูลรายการตรวจสอบจาก API
      const response = await callApi<{
        status?: boolean;
        message?: string;
        data?: {
          checksheet_info?: any;
          checksheetList_info?: any[];
          [key: string]: any;
        };
      }>(`/v1/maintenance-plan/list-check-sheet-today-assign?plan_id=${task.planId}`, 'GET');

      // ตรวจสอบ response ว่ามีข้อมูลหรือไม่
      if (!response) {
        throw new Error('ไม่ได้รับข้อมูลจาก API');
      }

      // ตรวจสอบ status ของ response
      if (response.status === false) {
        throw new Error(response.message || 'API ส่งกลับสถานะไม่สำเร็จ');
      }

      // ตรวจสอบว่ามี data หรือไม่
      if (!response.data) {
        throw new Error('ไม่พบข้อมูลรายการตรวจสอบ');
      }

      setWorkingHours(''); // Clear previous value
      setCurrentMileage('');
      setDateRefuel('');
      setAmountOfFuel('');
      setRecordingData(response.data);

      // สร้าง inspectionItems จาก checksheetList_info
      if (response.data.checksheetList_info && Array.isArray(response.data.checksheetList_info)) {
        const transformedItems: InspectionItem[] = response.data.checksheetList_info.map(
          (item: any, index: number) => {
            // แปลง check_results เป็น optionType
            const optionType =
              item.check_results === 1
                ? 'choice'
                : item.check_results === 2
                  ? 'textNote'
                  : item.check_results === 3
                    ? 'specifyTime'
                    : 'choice';

            return {
              id: index + 1,
              name: decodeHtmlEntities(item.checkpoint_name) || '',
              optionType: optionType,
              isCaptured: item.is_require_images || 3,
              status: null as 'pass' | 'fail' | null,
              standard: decodeHtmlEntities(item.standards) || '',
              method: decodeHtmlEntities(item.inspection_methods) || '',
              abnormalAction: decodeHtmlEntities(item.abnormal_behavior) || '',
              value: '',
              data_timeStart: '',
              data_timeEnd: '',
              imgEquip: '', // ไม่ใช้ imgEquip จาก mockup
              images: [],
            };
          },
        );
        setInspectionItems(transformedItems);
      } else {
        // ถ้าไม่มี checksheetList_info หรือไม่ใช่ array
        console.warn('No checksheetList_info found or invalid format');
        setInspectionItems([]);
      }

      setSelectedTask(task);
      setIsModalOpen(true);
    } catch (error: any) {
      console.error('Error loading checksheet data:', error);

      // แสดง error message ที่ละเอียดขึ้น
      let errorMessage = 'ไม่สามารถโหลดข้อมูลรายการตรวจสอบได้';

      if (error?.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      } else if (typeof error === 'string') {
        errorMessage = error;
      }

      Swal.fire({
        title: 'เกิดข้อผิดพลาด',
        text: errorMessage,
        icon: 'error',
        confirmButtonText: 'ตกลง',
      });
    }
  };

  const handleReturnWork = (task: CheckupTask) => {
    setSelectedTaskForReturn(task);
    setReturnReason('');
    setIsReturnModalOpen(true);
  };

  const handleCloseReturnModal = () => {
    setIsReturnModalOpen(false);
    setSelectedTaskForReturn(null);
    setReturnReason('');
  };

  const handleConfirmReturn = async () => {
    if (!returnReason.trim()) {
      Swal.fire({
        title: 'กรุณากรอกเหตุผล',
        text: 'โปรดกรอกเหตุผลในการคืนงานก่อนบันทึก',
        icon: 'warning',
        confirmButtonText: 'ตกลง',
      });
      return;
    }

    if (!selectedTaskForReturn?.planId) {
      Swal.fire({
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่พบข้อมูล plan_id',
        icon: 'error',
        confirmButtonText: 'ตกลง',
      });
      return;
    }

    try {
      // Call API to return work
      await callApi('/v1/maintenance-plan/return-task-today', 'POST', {
        plan_id: selectedTaskForReturn.planId,
        remark: returnReason,
      });

      // Close modal first to prevent overlapping
      handleCloseReturnModal();

      // Refresh the task list
      setCurrentPage(1);
      currentPageRef.current = 1;
      setHasMore(true);
      hasMoreRef.current = true;
      fetchTodayTasks(1, false);

      // Show success message after modal is closed
      Swal.fire('คืนงานสำเร็จ!', 'งานถูกคืนเรียบร้อยแล้ว', 'success');
    } catch (error: any) {
      console.error('Error returning task:', error);
      Swal.fire({
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถคืนงานได้',
        icon: 'error',
        confirmButtonText: 'ตกลง',
      });
    }
  };

  const handleAssignWork = (task: CheckupTask) => {
    setSelectedTaskForAssign(task);
    setSelectedAssignee('');
    setIsAssignModalOpen(true);
    // Fetch assignees if not already loaded
    if (assignees.length === 0) {
      fetchAssignees();
    }
  };

  const handleCloseAssignModal = () => {
    setIsAssignModalOpen(false);
    setSelectedTaskForAssign(null);
    setSelectedAssignee('');
  };

  const handleConfirmAssign = async () => {
    if (!selectedAssignee) {
      Swal.fire({
        title: 'กรุณาเลือกผู้รับผิดชอบ',
        text: 'โปรดเลือกผู้รับผิดชอบก่อนบันทึก',
        icon: 'warning',
        confirmButtonText: 'ตกลง',
      });
      return;
    }

    if (!selectedTaskForAssign?.planId) {
      Swal.fire({
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่พบข้อมูล plan_id',
        icon: 'error',
        confirmButtonText: 'ตกลง',
      });
      return;
    }

    try {
      // Call API to assign work
      await callApi('/v1/maintenance-plan/assign-task-today', 'POST', {
        plan_id: selectedTaskForAssign.planId,
        assignee: selectedAssignee, // running_no
      });

      // Close modal first to prevent overlapping
      handleCloseAssignModal();

      // Refresh the task list
      setCurrentPage(1);
      currentPageRef.current = 1;
      setHasMore(true);
      hasMoreRef.current = true;
      fetchTodayTasks(1, false);

      // Show success message after modal is closed
      Swal.fire('มอบหมายงานสำเร็จ!', 'งานถูกมอบหมายเรียบร้อยแล้ว', 'success');
    } catch (error: any) {
      console.error('Error assigning task:', error);
      Swal.fire({
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถมอบหมายงานได้',
        icon: 'error',
        confirmButtonText: 'ตกลง',
      });
    }
  };

  const handleCloseModal = () => {
    // ปิดทั้ง Recording Modal และ Lightbox Modal พร้อมกัน
    setIsModalOpen(false);
    setLightboxOpen(false);
    setSelectedTask(null);
    setModalStep('inspection');
    setSummaryText('');
    setAdditionalPdfFile(null);

    // Refresh API เพื่อดึงข้อมูลใหม่หลังจากปิด modal
    setCurrentPage(1);
    currentPageRef.current = 1;
    setHasMore(true);
    hasMoreRef.current = true;
    fetchTodayTasks(1, false);
  };

  // ตรวจสอบว่ามีรายการที่ไม่ครบถ้วนหรือไม่ (disable ปุ่ม "ถัดไป")
  const hasRequiredImageWarning = (): boolean => {
    if (!recordingData?.checksheetList_info || !Array.isArray(recordingData.checksheetList_info)) {
      return false;
    }

    for (let i = 0; i < inspectionItems.length; i++) {
      const item = inspectionItems[i];
      const apiItem = recordingData.checksheetList_info[i];

      if (!apiItem) continue;

      const checkResults = getCheckResults(apiItem, item);

      // ตรวจสอบ check_results = 1: ต้องเลือก "ปกติ" หรือ "ไม่ปกติ" (status ต้องไม่เป็น null)
      if (checkResults === 1) {
        if (item.status === null || item.status === undefined) {
          return true; // ยังไม่ได้เลือกสถานะ
        }
      }

      // ตรวจสอบ check_results = 2: ต้องกรอกค่า (value ต้องไม่ว่าง)
      if (checkResults === 2) {
        if (!item.value || item.value.trim() === '') {
          return true; // ยังไม่ได้กรอกค่า
        }
      }

      // ตรวจสอบ check_results = 3: ต้องกรอกเวลาเริ่มต้น/สิ้นสุด
      if (checkResults === 3) {
        const hasStart = String((item as any).data_timeStart ?? '').trim() !== '';
        const hasEnd = String((item as any).data_timeEnd ?? '').trim() !== '';
        if (!hasStart || !hasEnd) return true;
      }

      // ตรวจสอบเงื่อนไขการบังคับเพิ่มรูป
      const isRequireImages = apiItem.is_require_images || item.isCaptured || 1;
      const hasImages = item.images && item.images.length > 0;

      // เงื่อนไขการบังคับเพิ่มรูป:
      // is_require_images = 1: ไม่บังคับ
      // is_require_images = 2: บังคับเมื่อ status = 'fail' (ทั้ง check_results = 1 และ 2)
      // is_require_images = 3: บังคับเสมอ
      const isRequired =
        isRequireImages === 3 ||
        (isRequireImages === 2 && item.status === 'fail');

      if (isRequired && !hasImages) {
        return true; // มีรายการที่ต้องบังคับเพิ่มรูปแต่ยังไม่มีรูป
      }
    }

    return false;
  };

  const handleNextToSummary = () => {
    // ไปหน้า summary
    setModalStep('summary');
  };

  const handleBackToInspection = () => {
    setModalStep('inspection');
  };

  const handleAdditionalPdfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setAdditionalPdfFile(null);
      return;
    }
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setAdditionalPdfFile(null);
      e.target.value = '';
      Swal.fire({
        title: 'ไฟล์ไม่ถูกต้อง',
        text: 'กรุณาเลือกไฟล์ PDF เท่านั้น',
        icon: 'warning',
        confirmButtonText: 'ตกลง',
      });
      return;
    }
    setAdditionalPdfFile(file);
  };

  // Helper function to convert image URL to File
  const urlToFile = async (url: string, fileName: string): Promise<File | null> => {
    try {
      const accessToken = getAccessToken();
      const headers: HeadersInit = {};
      if (accessToken) {
        headers['Authorization'] = `Bearer ${accessToken}`;
      }

      const response = await fetch(url, { headers });
      if (!response.ok) return null;

      const blob = await response.blob();
      return new File([blob], fileName, { type: blob.type });
    } catch (error) {
      console.error('Error converting URL to File:', error);
      return null;
    }
  };

  // Helper function to get access token
  const getAccessToken = (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('accessToken');
  };

  // Helper function to get part_id from localStorage
  const getPartId = (): string | null => {
    if (typeof window === 'undefined') return null;
    try {
      const userStr = localStorage.getItem('user');
      if (!userStr) return null;
      const user = JSON.parse(userStr);
      return user?.part_id || null;
    } catch (error) {
      console.error('Error getting part_id from localStorage:', error);
      return null;
    }
  };

  // Helper function to handle print button click
  const handlePrint = (task: CheckupTask) => {
    // Remove any trailing slashes and ensure clean URL
    const baseUrl = `/pm-plan/checkup-history/view/${task.id}`.replace(/\/+$/, '');

    if (task.planId) {
      // Use URLSearchParams to properly construct query string
      const params = new URLSearchParams();
      params.set('part_id', task.planId);
      window.open(`${baseUrl}?${params.toString()}`, '_blank');
    } else {
      window.open(baseUrl, '_blank');
    }
  };

  const handleSaveData = async () => {
    console.log('========== [บันทึก] เริ่มบันทึกข้อมูล ==========');

    if (!selectedTask?.planId) {
      Swal.fire({
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่พบข้อมูล plan_id',
        icon: 'error',
        confirmButtonText: 'ตกลง',
      });
      return;
    }

    const flagType = recordingData?.is_flagtype || recordingData?.checksheet_info?.is_flagtype;
    const isVehicle = flagType == 1;
    const isMachine = flagType == 2;

    if (isVehicle) {
      if (!currentMileage.trim()) {
        Swal.fire({
          title: 'กรุณากรอกข้อมูล',
          text: 'กรุณาระบุ เลขไมล์ปัจจุบัน',
          icon: 'warning',
          confirmButtonText: 'ตกลง',
        });
        return;
      }

      const prevMileage = recordingData?.current_mileage || 0;
      if (Number(currentMileage) < Number(prevMileage)) {
        Swal.fire({
          title: 'ข้อมูลไม่ถูกต้อง',
          text: `เลขไมล์ปัจจุบันต้องไม่น้อยกว่าเลขไมล์เดิม (${prevMileage})`,
          icon: 'warning',
          confirmButtonText: 'ตกลง',
        });
        return;
      }
    }

    if (isMachine) {
      if (!workingHours.trim()) {
        Swal.fire({
          title: 'กรุณากรอกข้อมูล',
          text: 'กรุณาระบุ ชั่วโมงการทำงาน',
          icon: 'warning',
          confirmButtonText: 'ตกลง',
        });
        return;
      }

      const prevWorkingHours = recordingData?.working_hours || 0;
      // กรณีไม่มีมิเตอร์ชั่วโมงการทำงาน ให้กรอก 0 ได้ (API ไม่อัปเดต Equipments.working_hours เมื่อค่า <= 0)
      const isNoMeter = Number(workingHours) === 0;
      if (!isNoMeter && Number(workingHours) < Number(prevWorkingHours)) {
        Swal.fire({
          title: 'ข้อมูลไม่ถูกต้อง',
          text: `ชั่วโมงการทำงานต้องไม่น้อยกว่าชั่วโมงการทำงานเดิม (${prevWorkingHours})`,
          icon: 'warning',
          confirmButtonText: 'ตกลง',
        });
        return;
      }
    }

    const summary = calculateSummary();
    // คำนวณ qty_na จาก checksheetList_info สำหรับส่ง API
    const qtyNa =
      recordingData?.checksheetList_info?.filter((item: any) => item.check_results === 2).length ||
      0;
    console.log('[บันทึก] Summary:', summary);
    console.log('[บันทึก] Summary details:', {
      total: summary.total,
      pass: summary.pass,
      fail: summary.fail,
      na: qtyNa,
    });

    console.log('[บันทึก] Selected Task:', selectedTask);
    console.log('[บันทึก] Selected Task details:', {
      id: selectedTask?.id,
      planId: selectedTask?.planId,
      checksheetName: selectedTask?.checksheetName,
      equipmentName: selectedTask?.equipmentName,
      workOrderNo: selectedTask?.workOrderNo,
    });

    console.log('[บันทึก] Inspection Items:', inspectionItems);
    console.log('[บันทึก] Inspection Items count:', inspectionItems.length);
    inspectionItems.forEach((item, index) => {
      console.log(`[บันทึก] Item ${index + 1}:`, {
        id: item.id,
        name: item.name,
        status: item.status,
        optionType: item.optionType,
        value: item.value,
        isCaptured: item.isCaptured,
        imagesCount: item.images?.length || 0,
      });
    });

    console.log('[บันทึก] Summary Text:', summaryText);
    console.log('[บันทึก] Recording Data:', recordingData);
    console.log('[บันทึก] Recording Data details:', {
      checksheet_info: recordingData?.checksheet_info,
      checksheetList_info: recordingData?.checksheetList_info,
      checksheetList_info_count: recordingData?.checksheetList_info?.length || 0,
    });

    // Function to save data to API
    const saveToApi = async () => {
      try {
        // Create FormData
        const formData = new FormData();

        // Add basic fields
        formData.append('plan_id', selectedTask.planId || '');
        formData.append('remark', summaryText || '');
        formData.append('qty_normal', summary.pass.toString());
        formData.append('qty_na', qtyNa.toString());
        formData.append('qty_all', summary.total.toString());
        formData.append('qty_abnormal', summary.fail.toString());
        if (workingHours.trim()) formData.append('working_hours', workingHours.trim());
        if (currentMileage.trim()) formData.append('current_mileage', currentMileage.trim());
        if (dateRefuel.trim()) formData.append('dateRefuel', dateRefuel.trim());
        if (amountOfFuel.trim()) formData.append('amount_of_fuel', amountOfFuel.trim());
        if (additionalPdfFile) {
          formData.append('pdf_file', additionalPdfFile);
        }

        console.log('[บันทึก] FormData basic fields:', {
          plan_id: selectedTask.planId,
          remark: summaryText || '',
          qty_normal: summary.pass,
          qty_na: qtyNa,
          qty_all: summary.total,
          qty_abnormal: summary.fail,
        });

        // Map inspectionItems with checksheetList_info
        if (
          recordingData?.checksheetList_info &&
          Array.isArray(recordingData.checksheetList_info)
        ) {
          for (let i = 0; i < inspectionItems.length; i++) {
            const item = inspectionItems[i];
            const checksheetListInfo = recordingData.checksheetList_info[i];

            if (!checksheetListInfo?.checksheetList_id) {
              console.warn(`[บันทึก] Missing checksheetList_id for item ${i + 1}`);
              continue;
            }

            // Get checksheetList_id
            const checksheetListId = checksheetListInfo.checksheetList_id;

            // Map status to data_results
            // 0 = ยังไม่ได้เลือก, 1 = ปกติ (pass), 2 = ไม่ปกติ (fail)
            let dataResults = '0'; // default: ยังไม่ได้เลือก
            if (item.status === 'pass') {
              dataResults = '1'; // ปกติ
            } else if (item.status === 'fail') {
              dataResults = '2'; // ไม่ปกติ
            }

            // Get data_values (สำหรับ textNote type - การระบุค่า)
            // ส่งเฉพาะเมื่อเป็น textNote type หรือมีค่าที่ระบุ
            const dataValues =
              (item.optionType === 'textNote' || item.optionType === 2) && item.value
                ? item.value
                : '0';

            // Get comment (ถ้ามี)
            const comment = item.comment || '';

            // Add checksheetList fields
            formData.append(`checksheetList_id[${i}][checksheetList_id]`, checksheetListId);
            formData.append(`checksheetList_id[${i}][data_results]`, dataResults);
            formData.append(`checksheetList_id[${i}][data_values]`, dataValues);
            if (comment) {
              formData.append(`checksheetList_id[${i}][comments]`, comment);
            }

            // check_results = 3 (ระบุเวลา): ส่งเวลาเริ่มต้น/สิ้นสุด
            if (Number(checksheetListInfo?.check_results) === 3) {
              const start = String((item as any).data_timeStart ?? '').trim();
              const end = String((item as any).data_timeEnd ?? '').trim();
              if (start) formData.append(`checksheetList_id[${i}][data_timeStart]`, start);
              if (end) formData.append(`checksheetList_id[${i}][data_timeEnd]`, end);
            }

            console.log(`[บันทึก] Item ${i + 1} mapping:`, {
              checksheetList_id: checksheetListId,
              data_results: dataResults,
              data_values: dataValues,
              comment: comment,
              status: item.status,
              images: item.images,
            });

            // Handle images - convert URL/DataURL to File if needed
            // ส่งรูปทั้งหมด (สูงสุด 3 รูป) ในรูปแบบ array: checksheetList_id[i][img][0], [img][1], [img][2]
            if (item.images && item.images.length > 0) {
              // Loop ผ่านรูปทั้งหมด (สูงสุด 3 รูป)
              for (let imgIndex = 0; imgIndex < item.images.length && imgIndex < 3; imgIndex++) {
                const imageUrl = item.images[imgIndex];
                let file: File | null = null;

                try {
                  if (imageUrl.startsWith('data:')) {
                    // If it's a data URL (base64), convert to File
                    const response = await fetch(imageUrl);
                    const blob = await response.blob();
                    // Extract file extension from data URL or default to jpg
                    const mimeMatch = imageUrl.match(/data:([^;]+);/);
                    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
                    const extension = mimeType.split('/')[1] || 'jpg';
                    const fileName = `image_${i}_${imgIndex}_${Date.now()}.${extension}`;
                    file = new File([blob], fileName, { type: mimeType });
                    console.log(`[บันทึก] Item ${i + 1} image ${imgIndex + 1} added from data URL:`, fileName);
                  } else if (imageUrl.startsWith('blob:')) {
                    // If it's a blob URL, fetch it
                    const response = await fetch(imageUrl);
                    const blob = await response.blob();
                    const fileName = `image_${i}_${imgIndex}_${Date.now()}.${blob.type.split('/')[1] || 'jpg'}`;
                    file = new File([blob], fileName, { type: blob.type });
                    console.log(`[บันทึก] Item ${i + 1} image ${imgIndex + 1} added from blob URL:`, fileName);
                  } else if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
                    // If it's a URL, convert to File
                    const fileName = imageUrl.split('/').pop() || `image_${i}_${imgIndex}_${Date.now()}.jpg`;
                    file = await urlToFile(imageUrl, fileName);
                    if (file) {
                      console.log(`[บันทึก] Item ${i + 1} image ${imgIndex + 1} added from URL:`, fileName);
                    }
                  } else {
                    // If it's already a File object (shouldn't happen but just in case)
                    console.warn(`[บันทึก] Item ${i + 1} image ${imgIndex + 1} format not recognized:`, imageUrl);
                  }

                  // Append file to FormData in array format: checksheetList_id[i][img][0], [img][1], [img][2]
                  if (file) {
                    formData.append(`checksheetList_id[${i}][img][${imgIndex}]`, file);
                  }
                } catch (error) {
                  console.error(
                    `[บันทึก] Error converting image ${imgIndex + 1} for item ${i + 1}:`,
                    error,
                  );
                }
              }
            }
          }
        }

        console.log('[บันทึก] Sending FormData to API...');

        // Call API
        const response = await callApi(
          '/v1/maintenance-plan/save-check-sheet-today',
          'POST',
          formData,
        );

        console.log('[บันทึก] API Response:', response);

        return response;
      } catch (error: any) {
        console.error('[บันทึก] Error saving data:', error);
        throw error;
      }
    };

    // ตรวจสอบว่ามีรายการผิดปกติหรือไม่
    const hasAbnormalItems = summary.fail > 0;
    const equipmentId = String(recordingData?.EquipID ?? selectedTask?.qrCode ?? '').trim();
    const canSendRepair = equipmentId !== '' && equipmentId !== '-';
    let shouldSendRepair = false; // เก็บสถานะว่าต้องการส่งซ่อมหรือไม่

    // ถ้ามีรายการผิดปกติ ให้แสดงแจ้งเตือนเพื่อยืนยันก่อนบันทึก
    if (hasAbnormalItems && canSendRepair) {
      const confirmResult = await Swal.fire({
        title: 'พบรายการผิดปกติ',
        text: `มีรายการผิดปกติ ${summary.fail} รายการ ต้องการดำเนินการส่งซ่อมหรือไม่?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'ใช่, ส่งซ่อม',
        cancelButtonText: 'ไม่ส่ง',
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        reverseButtons: true,
      });

      // ไม่ว่าจะเลือก 'ใช่, ส่งซ่อม' หรือ 'ไม่ส่ง' ทั้งคู่จะบันทึกข้อมูล
      // แต่จะแยกแยะว่าเลือกส่งซ่อมหรือไม่
      if (confirmResult.isConfirmed) {
        // กด 'ใช่, ส่งซ่อม'
        shouldSendRepair = true;
        console.log('[บันทึก] ผู้ใช้เลือกส่งซ่อม - จะบันทึกข้อมูลและส่งซ่อม');
      } else {
        // กด 'ไม่ส่ง' - ยังคงบันทึกข้อมูล แต่ไม่ส่งซ่อม
        shouldSendRepair = false;
        console.log('[บันทึก] ผู้ใช้เลือกไม่ส่งซ่อม - จะบันทึกข้อมูลเท่านั้น');
      }
    } else if (hasAbnormalItems) {
      await Swal.fire({
        title: 'พบรายการผิดปกติ',
        text: `มีรายการผิดปกติ ${summary.fail} รายการ แต่ไม่สามารถแจ้งซ่อมได้เนื่องจากไม่มีเลขที่อุปกรณ์`,
        icon: 'warning',
        confirmButtonText: 'บันทึกผลตรวจ',
      });
    }

    // บันทึกข้อมูล (ทั้งกรณีปกติครบ, กรณีที่ยืนยันส่งซ่อม, และกรณีที่เลือกไม่ส่งซ่อม)
    // ไม่ว่าจะเลือกอะไรก็จะบันทึกข้อมูลทั้งคู่
    try {
      let repairPlanId: string | null = null;

      // Show loading
      Swal.fire({
        title: 'กำลังบันทึก...',
        text: 'กรุณารอสักครู่',
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        },
      });

      // ยิง API เพื่อบันทึกข้อมูล (ทั้งกรณี 'ใช่, ส่งซ่อม' และ 'ไม่ส่ง')
      await saveToApi();

      if (summary.fail > 0) {
        if (shouldSendRepair && canSendRepair) {
          console.log('[บันทึก] ส่งซ่อม', summary.fail, 'รายการ');
          console.log(
            '[บันทึก] รายการที่ผิดปกติ:',
            inspectionItems.filter((item) => item.status === 'fail'),
          );
          repairPlanId = selectedTask.planId;
        } else {
          console.log('[บันทึก] ไม่ส่งซ่อม', summary.fail, 'รายการ (บันทึกข้อมูลเท่านั้น)');
        }

        await Swal.fire('บันทึกสำเร็จ!', 'ข้อมูลถูกบันทึกเรียบร้อยแล้ว', 'success');
      } else {
        console.log('[บันทึก] ไม่มีรายการผิดปกติ - บันทึกปกติ');
        await Swal.fire('บันทึกสำเร็จ!', 'ข้อมูลถูกบันทึกเรียบร้อยแล้ว', 'success');
      }

      // ปิด modal และ reset state หลังบันทึกสำเร็จ
      handleCloseModal();

      if (repairPlanId) {
        setSelectedRepairPdfFile(additionalPdfFile);
        setSelectedRepairPlanId(repairPlanId);
      }
    } catch (error: any) {
      console.error('[บันทึก] Error:', error);
      Swal.fire({
        title: 'เกิดข้อผิดพลาด',
        text: error?.response?.data?.message || error?.message || 'ไม่สามารถบันทึกข้อมูลได้',
        icon: 'error',
        confirmButtonText: 'ตกลง',
      });
    }

    console.log('========== [บันทึก] เสร็จสิ้น ==========');
  };

  // Helper function to get image URL
  const getImageUrl = (imagePath: string): string => {
    if (!imagePath || imagePath.trim() === '') return '';
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }

    // Get API base URL
    const getApiBaseUrl = () => {
      if (typeof window !== 'undefined') {
        const hostname = window.location.hostname;
        const DOMAIN_DEV = process.env.NEXT_PUBLIC_DOMAIN_DEV || 'kdsdev.ptgpms.com';
        const DOMAIN_PROD = process.env.NEXT_PUBLIC_DOMAIN_PROD || 'ptgpms.com';
        if (hostname === 'localhost' || hostname.includes('127.0.0.1')) {
          return `https://www.${DOMAIN_DEV}/api/`;
        } else if (hostname.includes(DOMAIN_DEV)) {
          return `https://www.${DOMAIN_DEV}/api/`;
        } else {
          return `https://www.${DOMAIN_PROD}/api/`;
        }
      }
      return process.env.NEXT_PUBLIC_ENV === 'development'
        ? `https://www.${process.env.NEXT_PUBLIC_DOMAIN_DEV || 'kdsdev.ptgpms.com'}/api/`
        : `https://www.${process.env.NEXT_PUBLIC_DOMAIN_PROD || 'ptgpms.com'}/api/`;
    };

    const baseUrl = getApiBaseUrl();
    const cleanBaseUrl = baseUrl.endsWith('/api/') ? baseUrl : baseUrl.replace(/\/$/, '') + '/api/';

    // ดึงชื่อไฟล์จาก path
    const fileName = imagePath.split('/').pop() || imagePath;

    // ใช้ path /api/uploads/PmPlan/ ตามด้วยชื่อภาพ
    return `${cleanBaseUrl}uploads/PmPlan/${fileName}`;
  };

  const calculateSummary = () => {
    const total = inspectionItems.length;
    const pass = inspectionItems.filter((item) => item.status === 'pass').length;
    const fail = inspectionItems.filter((item) => item.status === 'fail').length;
    return { total, pass, fail };
  };

  // Mock inspection items with additional info
  const [inspectionItems, setInspectionItems] = useState<InspectionItem[]>([
    {
      id: 1,
      name: 'สายพานลำเลียง',
      optionType: 'choice',
      isCaptured: 1,
      status: 'pass',
      standard: 'สายพานต้องไม่มีรอยฉีกขาด ไม่หลวม',
      method: 'ตรวจสอบด้วยสายตา ใช้มือทดสอบความตึง',
      abnormalAction: 'แจ้งช่างซ่อมทันที หยุดการใช้งาน',
      value: '',
      imgEquip: '/images/pm-plan/images/equip01.jpg',
      images: [],
    },
    {
      id: 2,
      name: 'เรือ',
      optionType: 'choice',
      isCaptured: 3,
      status: 'fail',
      standard: 'ต้องไม่มีรอยร่วงรั่ว ไม่มีสนิม',
      method: 'ตรวจสอบด้วยสายตาและเครื่องมือวัด',
      abnormalAction: 'ทำความสะอาดและทาสีกันสนิม',
      value: '',
      imgEquip: '/images/pm-plan/images/equip02.jpg',
      images: [],
    },
    {
      id: 3,
      name: 'มอเตอร์',
      optionType: 'textNote',
      isCaptured: 3,
      status: null,
      standard: 'ไม่มีเสียงผิดปกติ อุณหภูมิไม่เกิน 80°C',
      method: 'ฟังเสียง วัดอุณหภูมิด้วย Thermometer',
      abnormalAction: 'หยุดเครื่อง ตรวจสอบสาเหตุ แจ้งช่างทันที',
      value: '10.5',
      imgEquip: '/images/pm-plan/images/equip03.jpg',
      images: [],
    },
    {
      id: 4,
      name: 'มูเล่ย์หัวคอนเวย์',
      optionType: 'choice',
      isCaptured: 3,
      status: null,
      standard: 'หมุนได้อย่างราบรื่น ไม่มีเสียงดัง',
      method: 'ตรวจสอบการหมุน ทดสอบการทำงาน',
      abnormalAction: 'ตรวจสอบและหล่อลื่นตามกำหนด',
      value: '',
      imgEquip: '/images/pm-plan/images/equip04.jpg',
      images: [],
    },
  ]);

  const [expandedItems, setExpandedItems] = useState<number[]>([]);
  const [commentExpandedItems, setCommentExpandedItems] = useState<number[]>([]);

  const toggleItemStatus = (itemId: number, newStatus: 'pass' | 'fail') => {
    setInspectionItems((items) =>
      items.map((item) =>
        item.id === itemId
          ? { ...item, status: item.status === newStatus ? null : newStatus }
          : item,
      ),
    );
  };

  const toggleItemInfo = (itemId: number) => {
    setExpandedItems((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId],
    );
  };

  const toggleItemComment = (itemId: number) => {
    setCommentExpandedItems((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId],
    );
  };

  const handleItemCommentChange = (itemId: number, comment: string) => {
    setInspectionItems((items) => items.map((it) => (it.id === itemId ? { ...it, comment } : it)));
  };

  const handlePassAll = () => {
    setInspectionItems((items) =>
      items.map((item) => {
        // ตั้งค่า status เป็น 'pass' เฉพาะรายการที่มีปุ่ม (choice type)
        // ไม่ตั้งค่าสำหรับ textNote type ที่ไม่มีปุ่ม
        if (item.optionType === 'choice' || item.optionType === 1) {
          return { ...item, status: 'pass' as const };
        }
        // คงค่าเดิมสำหรับ textNote type
        return item;
      }),
    );
  };

  const handleItemValueChange = (itemId: number, value: string) => {
    // อนุญาตเฉพาะตัวเลขและทศนิยม (เช่น 10.5, 123.456, 0.5)
    // อนุญาตให้มีจุดทศนิยมได้ 1 จุด และตัวเลขก่อนและหลังจุด
    const numericPattern = /^-?\d*\.?\d*$/;

    // ถ้า value เป็นค่าว่างหรือตรงกับ pattern ให้อัพเดท
    if (value === '' || numericPattern.test(value)) {
      setInspectionItems((items) => {
        const item = items.find((it) => it.id === itemId);
        if (!item) return items;

        // หา apiItem ที่ตรงกับ itemId (index = itemId - 1)
        const itemIndex = itemId - 1;
        const apiItem = recordingData?.checksheetList_info?.[itemIndex];

        // ถ้าเป็น check_results = 2 (textNote) และมี min_value/max_value ให้ตรวจสอบค่า
        let newStatus: 'pass' | 'fail' | null = item.status;
        if (
          apiItem?.check_results === 2 &&
          value !== '' &&
          value.trim() !== '' &&
          !isNaN(parseFloat(value))
        ) {
          const numValue = parseFloat(value);
          const minValue = apiItem.min_value !== null && apiItem.min_value !== undefined
            ? parseFloat(String(apiItem.min_value))
            : null;
          const maxValue = apiItem.max_value !== null && apiItem.max_value !== undefined
            ? parseFloat(String(apiItem.max_value))
            : null;

          // ตรวจสอบว่าค่าอยู่ในช่วงหรือไม่
          if (minValue !== null && maxValue !== null) {
            // มีทั้ง min และ max
            newStatus = numValue >= minValue && numValue <= maxValue ? 'pass' : 'fail';
          } else if (minValue !== null) {
            // มีเฉพาะ min
            newStatus = numValue >= minValue ? 'pass' : 'fail';
          } else if (maxValue !== null) {
            // มีเฉพาะ max
            newStatus = numValue <= maxValue ? 'pass' : 'fail';
          }
          // ถ้าไม่มี min และ max ไม่ต้องอัพเดท status
        } else if (value === '' || value.trim() === '') {
          // ถ้าลบค่าว่าง ให้ reset status
          newStatus = null;
        }

        return items.map((it) =>
          it.id === itemId ? { ...it, value, status: newStatus } : it,
        );
      });
    }
  };

  const toMinutes = (t: string): number | null => {
    const m = String(t || '').match(/^(\d{2})\.(\d{2})$/);
    if (!m) return null;
    const hh = Number(m[1]);
    const mm = Number(m[2]);
    if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
    return hh * 60 + mm;
  };

  const formatTimeDot = (raw: string): string => {
    // รับเฉพาะตัวเลข 0-9 สูงสุด 4 หลัก แล้วแสดงรูปแบบ HH.MM
    // ถ้าชั่วโมง > 23 หรือ นาที > 59 -> clamp (เช่น 10.60 => 10.59)
    const digits = String(raw || '').replace(/\D/g, '').slice(0, 4);
    if (digits.length === 0) return '';
    if (digits.length <= 2) {
      // allow partial HH, but keep leading zero (เช่น 08)
      if (digits.length === 1) return digits;
      const hh = Number(digits);
      if (!Number.isFinite(hh)) return '';
      return hh > 23 ? '23' : digits;
    }

    const hhRaw = Number(digits.slice(0, 2));
    const hh = Number.isFinite(hhRaw) ? Math.min(hhRaw, 23) : 0;

    // 3 digits: HH.M (ยังไม่ครบ 2 หลักของนาที)
    if (digits.length === 3) {
      const m1Raw = Number(digits.slice(2, 3));
      const m1 = Number.isFinite(m1Raw) ? Math.min(m1Raw, 5) : 0; // หลักสิบนาที 0-5
      return `${String(hh).padStart(2, '0')}.${String(m1)}`;
    }

    // 4 digits: HH.MM
    const mmRaw = Number(digits.slice(2, 4));
    const mm = Number.isFinite(mmRaw) ? Math.min(mmRaw, 59) : 0;
    return `${String(hh).padStart(2, '0')}.${String(mm).padStart(2, '0')}`;
  };

  const normalizeTimeOnBlur = (value: string): string => {
    // เติม 0 ให้ครบเมื่อกรอกไม่ครบหลัก แล้ว blur
    // ตัวอย่าง: 134 -> 13.40
    const digits = String(value || '').replace(/\D/g, '').slice(0, 4);
    if (digits.length === 0) return '';

    // 1 digit: H -> 0H.00
    if (digits.length === 1) {
      const hh = Math.min(Number(digits), 23);
      return `${String(hh).padStart(2, '0')}.00`;
    }
    // 2 digits: HH -> HH.00
    if (digits.length === 2) {
      const hh = Math.min(Number(digits), 23);
      return `${String(hh).padStart(2, '0')}.00`;
    }
    // 3 digits: HHM -> HH.M0 (M เป็นหลักสิบนาที)
    if (digits.length === 3) {
      const hh = Math.min(Number(digits.slice(0, 2)), 23);
      const tensMin = Math.min(Number(digits.slice(2, 3)), 5);
      return `${String(hh).padStart(2, '0')}.${String(tensMin)}0`;
    }
    // 4 digits: HHMM -> clamp ด้วย formatTimeDot
    return formatTimeDot(digits);
  };

  const applySwapIfNeeded = (next: any) => {
    const startMin = toMinutes(String(next.data_timeStart ?? ''));
    const endMin = toMinutes(String(next.data_timeEnd ?? ''));
    if (startMin !== null && endMin !== null && endMin < startMin) {
      const tmp = next.data_timeStart;
      next.data_timeStart = next.data_timeEnd;
      next.data_timeEnd = tmp;
    }
    return next;
  };

  const handleItemTimeChange = (
    itemId: number,
    field: 'data_timeStart' | 'data_timeEnd',
    value: string,
  ) => {
    setInspectionItems((items) =>
      items.map((it) => {
        if (it.id !== itemId) return it;
        const formatted = formatTimeDot(value);
        let next: any = { ...it, [field]: formatted };
        next = applySwapIfNeeded(next);
        const hasStart = String(next.data_timeStart ?? '').trim() !== '';
        const hasEnd = String(next.data_timeEnd ?? '').trim() !== '';
        return { ...next, status: hasStart && hasEnd ? 'pass' : null };
      }),
    );
  };

  const handleItemTimeBlur = (itemId: number, field: 'data_timeStart' | 'data_timeEnd') => {
    setInspectionItems((items) =>
      items.map((it) => {
        if (it.id !== itemId) return it;
        const current = String((it as any)?.[field] ?? '');
        const normalized = normalizeTimeOnBlur(current);
        let next: any = { ...it, [field]: normalized };
        next = applySwapIfNeeded(next);
        const hasStart = String(next.data_timeStart ?? '').trim() !== '';
        const hasEnd = String(next.data_timeEnd ?? '').trim() !== '';
        return { ...next, status: hasStart && hasEnd ? 'pass' : null };
      }),
    );
  };

  const getCheckResults = (apiItem: any, item: any): number => {
    if (apiItem?.check_results) return Number(apiItem.check_results);
    if (item?.optionType === 'choice') return 1;
    if (item?.optionType === 'textNote') return 2;
    if (item?.optionType === 'specifyTime') return 3;
    return 1;
  };

  const handleImageUpload = (itemId: number, event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    // เก็บ reference ของ input element เพื่อ reset ภายหลัง
    const inputElement = event.target;

    // ตรวจสอบจำนวนรูปภาพที่มีอยู่แล้ว
    const currentItem = inspectionItems.find((item) => item.id === itemId);
    const currentImageCount = currentItem?.images?.length || 0;
    const maxImages = 3;
    const remainingSlots = maxImages - currentImageCount;

    // ถ้ามีรูปครบ 3 ภาพแล้ว แสดงข้อความเตือนและไม่ให้เพิ่ม
    if (currentImageCount >= maxImages) {
      Swal.fire({
        title: 'ไม่สามารถเพิ่มรูปภาพได้',
        text: `แต่ละรายการสามารถเพิ่มรูปภาพได้มากสุด ${maxImages} ภาพเท่านั้น`,
        icon: 'warning',
        confirmButtonText: 'ตกลง',
      });
      // Reset input value
      if (inputElement) {
        inputElement.value = '';
      }
      return;
    }

    // จำกัดจำนวนไฟล์ที่เลือกให้ไม่เกินจำนวนที่เหลือ
    const filesToProcess = Array.from(files).slice(0, remainingSlots);
    const filesToReject = Array.from(files).slice(remainingSlots);

    // ถ้ามีไฟล์ที่เกิน ให้แจ้งเตือน
    if (filesToReject.length > 0) {
      Swal.fire({
        title: 'เพิ่มรูปภาพบางส่วน',
        text: `สามารถเพิ่มได้อีก ${remainingSlots} ภาพ (แต่ละรายการจำกัด ${maxImages} ภาพ) ไฟล์ที่เกินจะไม่ถูกเพิ่ม`,
        icon: 'info',
        confirmButtonText: 'ตกลง',
      });
    }

    // Create preview URLs for the uploaded images
    const newImageUrls: string[] = [];
    const totalFiles = filesToProcess.length;

    filesToProcess.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        newImageUrls.push(reader.result as string);
        if (newImageUrls.length === totalFiles) {
          // Update the item with new images
          setInspectionItems((items) =>
            items.map((item) =>
              item.id === itemId ? { ...item, images: [...item.images, ...newImageUrls] } : item,
            ),
          );
          // Reset input value หลังจากอัปเดต state เสร็จแล้ว เพื่อให้สามารถเลือกรูปเดิมได้อีกครั้ง
          setTimeout(() => {
            if (inputElement) {
              inputElement.value = '';
            }
          }, 100);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageClick = (images: string[], index: number) => {
    setLightboxImages(images);
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const handleRemoveImage = (itemId: number, imageIndex: number) => {
    setInspectionItems((items) =>
      items.map((item) =>
        item.id === itemId
          ? { ...item, images: item.images.filter((_, idx) => idx !== imageIndex) }
          : item,
      ),
    );
  };

  return (
    <div>
      <PageBreadCrumb
        pageTitle={pageTitle}
        pageName={['วางแผนการบำรุงรักษา', pageTitle]}
        paths={['', '/pm-plan', `/pm-plan/${pageSlug}`]}
      />

      {/* ช่องค้นหาตามอุปกรณ์ + ช่องผู้รับผิดชอบ + ปุ่มค้นหา/ล้างค่า */}
      <div className="flex flex-wrap items-end gap-4 mt-6 mb-4">
        <div className="w-56 min-w-[180px]">
          <Label className="block text-sm font-medium mb-2">ค้นหาตามอุปกรณ์</Label>
          <input
            type="text"
            placeholder="ค้นหาตามอุปกรณ์"
            value={inputSearchEquipment}
            onChange={(e) => setInputSearchEquipment(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
          />
        </div>
        <div className="w-56 min-w-[180px]">
          <Label className="block text-sm font-medium mb-2">ผู้รับผิดชอบ</Label>
          <Select2
            options={[
              { value: '', label: 'ทั้งหมด' },
              ...assignees.map((a: any) => ({
                value: String(a.running_no),
                label: `[${a.emp_code}] - ${a.name}`,
              })),
            ]}
            value={inputFilterAssignee}
            onChange={(value) => setInputFilterAssignee(value)}
            placeholder={isLoadingAssignees ? 'กำลังโหลด...' : 'เลือกผู้รับผิดชอบ'}
            isSearchable={true}
            disabled={isLoadingAssignees}
            className="w-full"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setSearchEquipment(inputSearchEquipment);
            setFilterAssignee(inputFilterAssignee);
            fetchTodayTasks(1, false, inputSearchEquipment, inputFilterAssignee);
          }}
          className="min-w-[80px] px-4 py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors font-medium text-sm border-0"
        >
          ค้นหา
        </button>
        <button
          type="button"
          onClick={() => {
            setInputSearchEquipment('');
            setInputFilterAssignee('');
            setSearchEquipment('');
            setFilterAssignee('');
            fetchTodayTasks(1, false, '', '');
          }}
          className="min-w-[80px] px-4 py-2.5 rounded-lg !bg-orange-500 !text-white hover:!bg-orange-600 transition-colors font-medium text-sm"
        >
          ล้างค่า
        </button>
        <div className="flex gap-2 ml-auto">
          <button
            onClick={() => setViewMode('grid')}
            className={`px-4 py-2 rounded-lg transition-colors ${viewMode === 'grid'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            title="แสดงแบบ Grid"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
              />
            </svg>
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-4 py-2 rounded-lg transition-colors ${viewMode === 'list'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            title="แสดงแบบ List"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex justify-center items-center py-12">
          <div className="flex flex-col items-center gap-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="text-gray-600 dark:text-gray-400">กำลังโหลดข้อมูล...</p>
          </div>
        </div>
      )}

      {/* Grid View */}
      {!isLoading && viewMode === 'grid' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-full">
          {tasks.map((task) => (
            <div
              key={task.id}
              onClick={() => handleCardClick(task.id)}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg transition-shadow cursor-pointer overflow-hidden w-full"
            >
              <div className="p-4">
                {/* Header with badges */}
                <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* PM Badge */}
                    <span className="bg-orange-500 text-white px-3 py-1 rounded-full font-semibold text-xs whitespace-nowrap">
                      {task.type}
                    </span>
                    {/* Date Badge */}
                    <span className="border-2 border-gray-300 dark:border-gray-600 px-3 py-1 rounded-full font-medium text-xs text-gray-700 dark:text-gray-300 whitespace-nowrap">
                      {task.date}
                    </span>
                  </div>
                  {/* Assign Work Button or Status Badge */}
                  {shouldShowAssignButton() && !task.hasAssignee && task.assignStatus !== 1 && (
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAssignWork(task);
                      }}
                      className="bg-blue-600 text-white px-3 py-1 rounded-full font-semibold text-sm cursor-pointer hover:bg-blue-700 transition-colors whitespace-nowrap"
                    >
                      มอบหมายงาน
                    </span>
                  )}
                  {shouldShowAssignButton() && task.assignStatus === 1 && (
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAssignWork(task);
                      }}
                      className="bg-red-600 text-white px-3 py-1 rounded-full font-semibold text-xs cursor-pointer hover:bg-red-700 transition-colors whitespace-nowrap"
                    >
                      รอมอบหมายงานใหม่
                    </span>
                  )}
                </div>

                {/* Checksheet Name */}
                <h3 className="text-sm font-bold text-blue-600 dark:text-blue-400 mb-3 line-clamp-2">
                  {task.checksheetName}
                </h3>

                {/* Equipment Name */}
                <p className="text-gray-800 dark:text-gray-200 font-medium mb-3 text-sm line-clamp-2">
                  {task.equipmentName}
                </p>

                {/* Details */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex flex-wrap">
                    <span className="text-gray-600 dark:text-gray-400 min-w-[100px]">
                      เลขที่ใบงาน PM
                    </span>
                    <span className="text-gray-800 dark:text-gray-200">: {task.workOrderNo}</span>
                  </div>
                  <div className="flex items-center flex-wrap">
                    <span className="text-gray-600 dark:text-gray-400 min-w-[100px]">
                      ผู้รับผิดชอบ
                    </span>

                    <span className="text-gray-800 dark:text-gray-200">: [{task.empCode}] - {task.companyName}</span>
                    {task.assignStatus === 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAssignWork(task);
                        }}
                        className="ml-2 text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                        title="มอบหมายงานใหม่"
                      >
                        <svg
                          className="w-3 h-3"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                          />
                        </svg>
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap">
                    <span className="text-gray-600 dark:text-gray-400 min-w-[100px]">
                      เลขที่อุปกรณ์
                    </span>
                    <span className="text-gray-800 dark:text-gray-200">: {task.qrCode}</span>
                  </div>

                  <div className="flex flex-wrap">
                    <span className="text-gray-600 dark:text-gray-400 min-w-[100px]">แผนก</span>
                    <span className="text-gray-800 dark:text-gray-200">: {task.department}</span>
                  </div>
                  <div className="flex flex-wrap">
                    <span className="text-gray-600 dark:text-gray-400 min-w-[100px]">คำอธิบาย</span>
                    <span className="text-gray-800 dark:text-gray-200">
                      : {task.checksheetDescription}
                    </span>
                  </div>
                </div>

                {/* Location */}
                <div className="flex items-center gap-1.5 mt-3 text-xs text-gray-700 dark:text-gray-300">
                  <svg className="w-4 h-4 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span className="truncate">{task.location}</span>
                </div>

                {/* Action Buttons */}
                <div
                  className="flex gap-2 mt-3 justify-end flex-wrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    variant="outline"
                    onClick={() => handlePrint(task)}
                    className="flex items-center gap-2 !py-1 !px-3 !text-xs !rounded-sm"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                      />
                    </svg>
                    พิมพ์
                  </Button>
                  {shouldShowStartRecordingButton(task) && (
                    <Button
                      variant="outline"
                      onClick={() => handleStartRecording(task)}
                      className="flex items-center gap-2 !py-1 !px-3 !text-xs !rounded-sm"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                        />
                      </svg>
                      เริ่มบันทึก
                    </Button>
                  )}
                  {task.hasAssignee && task.assignStatus !== 1 && (
                    <Button
                      variant="outline"
                      onClick={() => handleReturnWork(task)}
                      className="flex items-center gap-2 !py-1 !px-3 !text-xs !rounded-sm !border-orange-500 !text-orange-600 hover:!bg-orange-50 dark:hover:!bg-orange-900/20"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                        />
                      </svg>
                      คืนงาน
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List View */}
      {!isLoading && viewMode === 'list' && (
        <div className="space-y-4">
          {tasks.map((task) => (
            <div
              key={task.id}
              onClick={() => handleCardClick(task.id)}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg transition-shadow cursor-pointer overflow-hidden"
            >
              <div className="p-6">
                <div className="flex flex-col md:flex-row md:items-center gap-4">
                  {/* Left Section - Badges and Title */}
                  <div className="flex-1">
                    {/* Header with badges */}
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        {/* PM Badge */}
                        <span className="bg-orange-500 text-white px-4 py-2 rounded-full font-semibold text-sm">
                          {task.type}
                        </span>
                        {/* Date Badge */}
                        <span className="border-2 border-gray-300 dark:border-gray-600 px-4 py-2 rounded-full font-medium text-sm text-gray-700 dark:text-gray-300">
                          {task.date}
                        </span>

                        {shouldShowAssignButton() &&
                          !task.hasAssignee &&
                          task.assignStatus !== 1 && (
                            <span
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAssignWork(task);
                              }}
                              className="bg-blue-600 text-white px-4 py-2 rounded-full font-semibold text-sm cursor-pointer hover:bg-blue-700 transition-colors"
                            >
                              มอบหมายงาน
                            </span>
                          )}
                        {shouldShowAssignButton() && task.assignStatus === 1 && (
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAssignWork(task);
                            }}
                            className="bg-red-600 text-white px-4 py-2 rounded-full font-semibold text-xs cursor-pointer hover:bg-red-700 transition-colors"
                          >
                            รอมอบหมายงานใหม่
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Checksheet Name */}
                    <h3 className="text-md font-bold text-blue-600 dark:text-blue-400 mb-2">
                      {task.checksheetName}
                    </h3>

                    {/* Equipment Name */}
                    <p className="text-gray-800 dark:text-gray-200 font-medium mb-3 text-md">
                      {task.equipmentName}
                    </p>

                    {/* Location */}
                    <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                        <path
                          fillRule="evenodd"
                          d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span>{task.location}</span>
                    </div>
                  </div>

                  {/* Right Section - Details */}
                  <div className="md:w-96 space-y-2 text-sm">
                    <div className="flex">
                      <span className="text-gray-600 dark:text-gray-400 min-w-[120px]">
                        เลขที่ใบงาน PM
                      </span>
                      <span className="text-gray-800 dark:text-gray-200">: {task.workOrderNo}</span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-gray-600 dark:text-gray-400 min-w-[120px]">
                        ผู้รับผิดชอบ
                      </span>
                      <span className="text-gray-800 dark:text-gray-200">: [{task.empCode}] -{task.companyName}</span>
                      {task.assignStatus === 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAssignWork(task);
                          }}
                          className="ml-2 text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                          title="มอบหมายงานใหม่"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                        </button>
                      )}
                    </div>
                    <div className="flex">
                      <span className="text-gray-600 dark:text-gray-400 min-w-[120px]">
                        เลขที่อุปกรณ์
                      </span>
                      <span className="text-gray-800 dark:text-gray-200">: {task.qrCode}</span>
                    </div>

                    <div className="flex">
                      <span className="text-gray-600 dark:text-gray-400 min-w-[120px]">แผนก</span>
                      <span className="text-gray-800 dark:text-gray-200">: {task.department}</span>
                    </div>
                    <div className="flex">
                      <span className="text-gray-600 dark:text-gray-400 min-w-[120px]">คำอธิบาย</span>
                      <span className="text-gray-800 dark:text-gray-200">
                        : {task.checksheetDescription}
                      </span>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 mt-4" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="outline"
                        onClick={() => handlePrint(task)}
                        className="flex items-center gap-2 text-sm"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                          />
                        </svg>
                        พิมพ์
                      </Button>
                      {shouldShowStartRecordingButton(task) && (
                        <Button
                          variant="outline"
                          onClick={() => handleStartRecording(task)}
                          className="flex items-center gap-2 text-sm"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                            />
                          </svg>
                          เริ่มบันทึก
                        </Button>
                      )}
                      {task.hasAssignee && task.assignStatus !== 1 && (
                        <Button
                          variant="outline"
                          onClick={() => handleReturnWork(task)}
                          className="flex items-center gap-2 text-sm !border-orange-500 !text-orange-600 hover:!bg-orange-50 dark:hover:!bg-orange-900/20"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                            />
                          </svg>
                          คืนงาน
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Loading More Indicator */}
      {isLoadingMore && (
        <div className="flex justify-center items-center py-6">
          <div className="flex flex-col items-center gap-2">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="text-gray-600 dark:text-gray-400 text-sm">กำลังโหลดข้อมูลเพิ่ม...</p>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && tasks.length === 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 mt-6">
          <p className="text-gray-500 dark:text-gray-400 text-center">
            ไม่มีงานตรวจเช็คสำหรับวันนี้
          </p>
        </div>
      )}

      {selectedRepairPlanId && (
        <RepairServiceFormModal
          key={selectedRepairPlanId}
          eventId={selectedRepairPlanId}
          source="plan"
          initialActualMileage={currentMileage}
          initialAttachedFile={selectedRepairPdfFile}
          useFormPlanFlow
          isOpen={true}
          onClose={() => {
            setSelectedRepairPlanId(null);
            setSelectedRepairPdfFile(null);
          }}
          onSuccess={() => {
            setSelectedRepairPlanId(null);
            setSelectedRepairPdfFile(null);
          }}
        />
      )}

      {/* Recording Modal */}
      {isModalOpen && selectedTask && (
        <div className="fixed inset-0 z-[1060] flex items-start justify-center bg-black bg-opacity-50 overflow-y-auto p-2 sm:p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-6xl my-2 sm:my-8">
            {/* Modal Header */}
            <div className="p-4 sm:p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-gray-200">
                  {selectedTask.date}
                </h2>
                <button
                  onClick={handleCloseModal}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                <div>
                  <div className="w-full">
                    <h3 className="text-lg sm:text-xl font-bold text-blue-600 dark:text-blue-400 mb-3 break-words">
                      {decodeHtmlEntities(recordingData?.checksheet_info?.checksheet_name) || selectedTask.checksheetName}
                    </h3>

                    <div className="text-sm space-y-1.5 text-gray-700 dark:text-gray-300">
                      <div className="flex flex-wrap sm:flex-nowrap">
                        <span className="text-gray-600 dark:text-gray-400 min-w-[105px] sm:min-w-[120px] flex-shrink-0">
                          เลขที่ใบงาน PM
                        </span>
                        <span className="text-gray-800 dark:text-gray-200 break-words flex-1">
                          : {recordingData?.pm_no || selectedTask.workOrderNo}
                        </span>
                      </div>
                      <div className="flex flex-wrap sm:flex-nowrap">
                        <span className="text-gray-600 dark:text-gray-400 min-w-[105px] sm:min-w-[120px] flex-shrink-0">
                          ผู้รับผิดชอบ
                        </span>
                        <span className="text-gray-800 dark:text-gray-200 break-words flex-1">
                          : {selectedTask.companyName}
                        </span>
                      </div>
                      <div className="flex flex-wrap sm:flex-nowrap">
                        <span className="text-gray-600 dark:text-gray-400 min-w-[105px] sm:min-w-[120px] flex-shrink-0">
                          เลขที่อุปกรณ์
                        </span>
                        <span className="text-gray-800 dark:text-gray-200 break-words flex-1">
                          : [{decodeHtmlEntities(recordingData?.EquipID) || selectedTask.qrCode} - {recordingData?.EquipDescription}]
                        </span>
                      </div>

                      <div className="flex flex-wrap sm:flex-nowrap">
                        <span className="text-gray-600 dark:text-gray-400 min-w-[105px] sm:min-w-[120px] flex-shrink-0">แผนก</span>
                        <span className="text-gray-800 dark:text-gray-200 break-words flex-1">
                          : {selectedTask.department}
                        </span>
                      </div>
                      <div className="flex flex-wrap sm:flex-nowrap">
                        <span className="text-gray-600 dark:text-gray-400 min-w-[105px] sm:min-w-[120px] flex-shrink-0">คำอธิบาย</span>
                        <span className="text-gray-800 dark:text-gray-200 break-words flex-1">
                          : {selectedTask.checksheetDescription}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {recordingData?.checksheet_info?.checkpoint_image && (
                  <div className="flex justify-center md:justify-end items-center mt-2 md:-mt-4">
                    <div className="w-48 h-48 sm:w-64 sm:h-64 relative overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
                      <Image
                        src={getImageUrl(recordingData.checksheet_info.checkpoint_image)}
                        alt="Image"
                        fill
                        onClick={() =>
                          handleImageClick(
                            [getImageUrl(recordingData.checksheet_info.checkpoint_image)],
                            0,
                          )
                        }
                        className="cursor-pointer hover:opacity-80 transition-opacity object-cover"
                      />
                    </div>
                  </div>
                )}
              </div>
              <div className="text-sm">
                {(() => {
                  const flagType = recordingData?.is_flagtype || recordingData?.checksheet_info?.is_flagtype;
                  const isVehicle = flagType == 1;
                  const isMachine = flagType == 2;

                  if (isVehicle) {
                    return (
                      <div className="flex flex-col space-y-3 mt-4 mb-2">
                        <div className="flex flex-wrap items-center gap-y-3 gap-x-6">
                          {/* เลขไมล์ปัจจุบัน */}
                          <div className="flex flex-col sm:flex-row sm:items-center w-full sm:w-auto">
                            <span className="text-gray-600 dark:text-gray-400 min-w-[105px] sm:min-w-[120px] mb-1 sm:mb-0">
                              เลขไมล์ปัจจุบัน <span className="text-red-500">*</span>
                            </span>
                            <div className="relative flex flex-col w-full sm:w-auto">
                              <input
                                type="number"
                                className="w-full sm:w-48 border border-gray-300 dark:border-gray-600 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-blue-500 bg-white dark:bg-gray-700"
                                placeholder="ระบุเลขไมล์ปัจจุบัน"
                                value={currentMileage}
                                onChange={(e) => setCurrentMileage(e.target.value)}
                              />
                              {recordingData?.current_mileage != null && (
                                <span className="sm:absolute sm:top-full sm:left-0 mt-0.5 text-xs text-gray-500 whitespace-nowrap">
                                  เลขไมล์ล่าสุด: {recordingData?.current_mileage}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* วันที่เติมน้ำมัน */}
                          <div className="flex flex-col sm:flex-row sm:items-center w-full sm:w-auto">
                            <span className="text-gray-600 dark:text-gray-400 min-w-[105px] sm:min-w-0 sm:mr-3 mb-1 sm:mb-0">
                              วันที่เติมน้ำมัน
                            </span>
                            <div className="w-full sm:w-[160px]">
                              <DatePickerCalendar
                                value={dateRefuel}
                                onSelect={(date: string) => setDateRefuel(date)}
                              />
                            </div>
                          </div>

                          {/* จำนวน (ลิตร) */}
                          <div className="flex flex-col sm:flex-row sm:items-center w-full sm:w-auto">
                            <span className="text-gray-600 dark:text-gray-400 min-w-[105px] sm:min-w-0 sm:mr-3 mb-1 sm:mb-0 whitespace-nowrap">
                              จำนวน (ลิตร)
                            </span>
                            <input
                              type="number"
                              className="w-full sm:w-[120px] border border-gray-300 dark:border-gray-600 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-blue-500 bg-white dark:bg-gray-700"
                              placeholder="ระบุจำนวน"
                              value={amountOfFuel}
                              onChange={(e) => setAmountOfFuel(e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  }

                  if (isMachine) {
                    return (
                      <div className="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-0 mt-4 mb-2">
                        <span className="text-gray-600 dark:text-gray-400 min-w-[105px] sm:min-w-[120px] sm:pt-1.5">
                          ชั่วโมงการทำงาน<span className="text-red-500">*</span>
                        </span>
                        <div className="flex flex-col w-full sm:w-auto">
                          <input
                            type="number"
                            className="w-full sm:w-64 border border-gray-300 dark:border-gray-600 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-blue-500 bg-white dark:bg-gray-700"
                            placeholder="ระบุชั่วโมงการทำงาน"
                            value={workingHours}
                            onChange={(e) => setWorkingHours(e.target.value)}
                          />
                          {recordingData?.working_hours != null && (
                            <span className="mt-0.5 text-xs text-gray-500 whitespace-nowrap">
                              ชั่วโมงการทำงานล่าสุด: {recordingData?.working_hours}
                            </span>
                          )}
                          <span className="mt-0.5 text-xs text-red-500">
                            หมายเหตุ: กรณีไม่มีตัวมิเตอร์ชั่วโมงการทำงานให้ระบุค่า 0
                          </span>
                        </div>
                      </div>
                    );
                  }

                  return null;
                })()}
              </div>
            </div>


            {/* Modal Body - Inspection Items */}
            {modalStep === 'inspection' ? (
              <div className="p-3 sm:p-6">
                <div className="space-y-4">
                  {inspectionItems.map((item: InspectionItem, index: number) => {
                    // ใช้ชื่อจาก checksheetList_info ถ้ามี
                    const apiItem = recordingData?.checksheetList_info?.[index];
                    const displayName = decodeHtmlEntities(apiItem?.checkpoint_name) || item.name;

                    // ตรวจสอบว่าต้องบังคับเพิ่มรูปหรือไม่
                    const isRequireImages = apiItem?.is_require_images || item.isCaptured || 1;
                    const checkResults = getCheckResults(apiItem, item);

                    // เงื่อนไขการบังคับเพิ่มรูป:
                    // is_require_images = 1: ไม่บังคับ
                    // is_require_images = 2: บังคับเมื่อ status = 'fail' (ทั้ง check_results = 1 และ 2)
                    // is_require_images = 3: บังคับเสมอ
                    const isRequired =
                      isRequireImages === 3 ||
                      (isRequireImages === 2 && item.status === 'fail');
                    const hasImages = item.images && item.images.length > 0;
                    const showWarning = isRequired && !hasImages;

                    return (
                      <div key={item.id}>
                        <div className="border border-gray-200 dark:border-gray-700 rounded-lg">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 sm:p-4 hover:bg-gray-50 dark:hover:bg-gray-700">
                            <div className="flex-1 w-full">
                              <h4 className="flex items-start gap-3 font-medium text-gray-900 dark:text-gray-100 text-sm sm:text-base">
                                {(() => {
                                  // ใช้รูปภาพจาก checksheetList_info.images ถ้ามี
                                  const imagePath =
                                    apiItem?.images && apiItem.images.trim() !== ''
                                      ? apiItem.images
                                      : null;
                                  if (imagePath) {
                                    const imageUrl = getImageUrl(imagePath);
                                    return (
                                      <Image
                                        src={imageUrl}
                                        alt="Image"
                                        width={60}
                                        height={60}
                                        onClick={() => handleImageClick([imageUrl], 0)}
                                        className="rounded-lg cursor-pointer hover:opacity-80 transition-opacity flex-shrink-0"
                                      />
                                    );
                                  }
                                  return null;
                                })()}
                                <span className="break-words">
                                  {item.id}. {displayName}
                                </span>
                              </h4>
                            </div>

                            <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto justify-end">
                              {/* ปุ่มรูปภาพ: แสดงในทุกข้อ */}
                              <div className="relative items-center">
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  onChange={(e) => handleImageUpload(item.id, e)}
                                  className="hidden"
                                  id={`image-upload-${item.id}`}
                                  disabled={item.images.length >= 3}
                                />
                                <label
                                  htmlFor={`image-upload-${item.id}`}
                                  className={`inline-flex items-center justify-center w-10 h-10 rounded-lg transition-colors ${item.images.length >= 3
                                    ? 'bg-gray-300 dark:bg-gray-600 cursor-not-allowed opacity-60'
                                    : 'bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 cursor-pointer'
                                    }`}
                                  title={
                                    item.images.length >= 3
                                      ? 'เพิ่มรูปภาพได้มากสุด 3 ภาพต่อรายการ'
                                      : `เพิ่มรูปภาพ (${item.images.length}/3)`
                                  }
                                >
                                  {item.images.length > 0 ? (
                                    <div className="relative">
                                      <svg
                                        className={`w-10 h-10 ${item.images.length >= 3
                                          ? 'text-gray-500 dark:text-gray-400'
                                          : 'text-green-600 dark:text-green-400'
                                          }`}
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                      >
                                        <path
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          strokeWidth={2}
                                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                        />
                                      </svg>
                                      <span
                                        className={`absolute -top-1 -right-1 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center ${item.images.length >= 3
                                          ? 'bg-gray-500 dark:bg-gray-400'
                                          : 'bg-green-600'
                                          }`}
                                      >
                                        {item.images.length}
                                      </span>
                                    </div>
                                  ) : (
                                    <svg
                                      className="w-10 h-10 text-gray-600 dark:text-gray-400"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                      />
                                    </svg>
                                  )}
                                </label>
                              </div>
                              {/* ปุ่ม "ปกติ" และ "ไม่ปกติ": แสดงเมื่อ check_results เป็น 1 */}
                              {(apiItem
                                ? apiItem.check_results === 1
                                : item.optionType === 'choice') && (
                                  <>
                                    <button
                                      onClick={() => toggleItemStatus(item.id, 'pass')}
                                      className={`px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-colors ${item.status === 'pass'
                                        ? 'bg-green-500 text-white'
                                        : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
                                        }`}
                                    >
                                      ปกติ
                                    </button>
                                    <button
                                      onClick={() => toggleItemStatus(item.id, 'fail')}
                                      className={`px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-colors ${item.status === 'fail'
                                        ? 'bg-red-500 text-white'
                                        : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
                                        }`}
                                    >
                                      ไม่ปกติ
                                    </button>
                                  </>
                                )}
                              {/* Input สำหรับกรอกตัวเลข: แสดงเมื่อ check_results เป็น 2 */}
                              {(apiItem
                                ? apiItem.check_results === 2
                                : item.optionType === 'textNote') && (
                                  <Input
                                    type="text"
                                    inputMode="decimal"
                                    value={item.value}
                                    onChange={(e) => handleItemValueChange(item.id, e.target.value)}
                                    className="!w-24"
                                    placeholder="0.00"
                                    pattern="[0-9]*\.?[0-9]*"
                                  />
                                )}

                              {/* Input สำหรับระบุเวลา: แสดงเมื่อ check_results เป็น 3 */}
                              {(apiItem
                                ? apiItem.check_results === 3
                                : item.optionType === 'specifyTime') && (
                                  <div className="flex items-center gap-2">
                                    <Input
                                      type="text"
                                      inputMode="numeric"
                                      value={(item as any).data_timeStart ?? ''}
                                      onChange={(e) =>
                                        handleItemTimeChange(item.id, 'data_timeStart', e.target.value)
                                      }
                                      onBlur={() => handleItemTimeBlur(item.id, 'data_timeStart')}
                                      className="!w-20 sm:!w-24"
                                      placeholder="00.00"
                                    />
                                    <span className="text-gray-500">-</span>
                                    <Input
                                      type="text"
                                      inputMode="numeric"
                                      value={(item as any).data_timeEnd ?? ''}
                                      onChange={(e) =>
                                        handleItemTimeChange(item.id, 'data_timeEnd', e.target.value)
                                      }
                                      onBlur={() => handleItemTimeBlur(item.id, 'data_timeEnd')}
                                      className="!w-20 sm:!w-24"
                                      placeholder="23.59"
                                    />
                                  </div>
                                )}

                              <button
                                onClick={() => toggleItemComment(item.id)}
                                className={`px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center ${commentExpandedItems.includes(item.id)
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
                                  }`}
                                title="Comment"
                              >
                                <svg
                                  className="w-5 h-5"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                                  />
                                </svg>
                              </button>

                              <button
                                onClick={() => toggleItemInfo(item.id)}
                                className="px-3 sm:px-4 py-2 border-2 border-blue-500 text-blue-500 rounded-lg text-sm font-medium hover:bg-blue-50 dark:hover:bg-blue-900"
                              >
                                info
                              </button>
                            </div>
                          </div>
                          {/* ข้อความเตือนสีแดงเมื่อบังคับเพิ่มรูปแต่ยังไม่มีรูป - แสดงข้างล่างของส่วนปุ่ม */}
                          {showWarning && (
                            <div className="px-4 pb-2">
                              <p className="text-xs text-red-500 dark:text-red-400 text-right">
                                * กรุณาเพิ่มรูปภาพ
                              </p>
                            </div>
                          )}

                          {/* Image Thumbnails */}
                          {item.images.length > 0 && (
                            <div className="m-2 p-3 bg-green-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                              <h5 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                                รูปภาพที่แนบ ({item.images.length})
                              </h5>
                              <div className="flex flex-wrap gap-2">
                                {item.images.map((image, idx) => (
                                  <div key={idx} className="relative group">
                                    <img
                                      src={image}
                                      alt={`${item.name} - ${idx + 1}`}
                                      className="w-20 h-20 object-cover rounded-lg cursor-pointer border-2 border-gray-300 dark:border-gray-600 hover:border-blue-500 transition-colors"
                                      onClick={() => handleImageClick(item.images, idx)}
                                    />
                                    <button
                                      onClick={() => handleRemoveImage(item.id, idx)}
                                      className="absolute top-0 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                                    >
                                      <svg
                                        className="w-4 h-4"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                      >
                                        <path
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          strokeWidth={2}
                                          d="M6 18L18 6M6 6l12 12"
                                        />
                                      </svg>
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Expandable Info Section */}
                          {expandedItems.includes(item.id) && (
                            <div className="m-2 p-4 bg-yellow-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                              <div className="space-y-3 text-sm">
                                <div>
                                  <h5 className="font-bold text-cyan-700 dark:text-gray-300 mb-1">
                                    มาตรฐานการตรวจสอบ:
                                  </h5>
                                  <p className="text-gray-600 dark:text-gray-400">
                                    {decodeHtmlEntities(apiItem?.standards) || item.standard}
                                  </p>
                                </div>
                                <div>
                                  <h5 className="font-bold text-cyan-700 dark:text-gray-300 mb-1">
                                    วิธีการตรวจสอบและอุปกรณ์ที่ใช้:
                                  </h5>
                                  <p className="text-gray-600 dark:text-gray-400">
                                    {decodeHtmlEntities(apiItem?.inspection_methods) || item.method}
                                  </p>
                                </div>
                                <div>
                                  <h5 className="font-bold text-cyan-700 dark:text-gray-300 mb-1">
                                    ข้อปฏิบัติเมื่อผิดปกติ:
                                  </h5>
                                  <p className="text-gray-600 dark:text-gray-400">
                                    {decodeHtmlEntities(apiItem?.abnormal_behavior) || item.abnormalAction}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Expandable Comment Section */}
                          {commentExpandedItems.includes(item.id) && (
                            <div className="m-2 p-4 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                              <div className="flex flex-col gap-2">
                                <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                                  Comment
                                </label>
                                <TextArea
                                  value={item.comment || ''}
                                  onChange={(e) => handleItemCommentChange(item.id, e.target.value)}
                                  rows={2}
                                  placeholder="กรอกข้อความ..."
                                  className="w-full"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-4 sm:p-6">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
                  ผลการสรุปงาน / ข้อเสนอแนะ
                </h3>
                <textarea
                  value={summaryText}
                  onChange={(e) => setSummaryText(e.target.value)}
                  className="w-full h-40 p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200 resize-none"
                  placeholder="กรุณากรอกผลการสรุปงานและข้อเสนอแนะ..."
                />

                {/* Additional PDF */}
                <div className="mt-4">
                  <label className="block text-sm font-medium mb-2">
                    เอกสารเพิ่มเติม
                  </label>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                    (รองรับเอกสาร .pdf file เท่านั้น)
                  </p>
                  {!additionalPdfFile ? (
                    <div className="flex items-center gap-3">
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={handleAdditionalPdfChange}
                        id="pdf-file-input"
                        className="hidden"
                      />
                      <label
                        htmlFor="pdf-file-input"
                        className="cursor-pointer px-4 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600"
                      >
                        Choose File
                      </label>
                      <span className="text-sm text-gray-500 dark:text-gray-400">No file chosen</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <p className="flex-1 text-sm text-gray-700 dark:text-gray-200 truncate">
                        {additionalPdfFile.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => setAdditionalPdfFile(null)}
                        className="px-3 py-2 rounded-md border border-red-300 dark:border-red-600 text-sm text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                        title="ลบไฟล์"
                      >
                        ลบไฟล์
                      </button>
                    </div>
                  )}
                </div>

                {/* Summary Statistics */}
                <div className="mt-6 bg-gray-50 dark:bg-gray-700 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                    สรุปผลการตรวจสอบ
                  </h4>
                  <div className="grid grid-cols-3 gap-2 sm:gap-4 text-center">
                    <div>
                      <div className="text-2xl sm:text-3xl font-bold text-blue-600 dark:text-blue-400">
                        {calculateSummary().total}
                      </div>
                      <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">ทั้งหมด</div>
                    </div>
                    <div>
                      <div className="text-2xl sm:text-3xl font-bold text-green-600 dark:text-green-400">
                        {calculateSummary().pass}
                      </div>
                      <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">ปกติ</div>
                    </div>
                    <div>
                      <div className="text-2xl sm:text-3xl font-bold text-red-600 dark:text-red-400">
                        {calculateSummary().fail}
                      </div>
                      <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">ไม่ปกติ</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Modal Footer */}
            <div className="p-4 sm:p-6 border-t border-gray-200 dark:border-gray-700 flex flex-wrap justify-end gap-2 sm:gap-3">
              {modalStep === 'inspection' ? (
                <>
                  <Button
                    variant="outline"
                    onClick={handlePassAll}
                    className="!bg-green-600 text-white hover:!bg-green-700 flex-1 sm:flex-initial"
                  >
                    ปกติทั้งหมด
                  </Button>
                  <Button
                    variant="primary"
                    onClick={handleNextToSummary}
                    disabled={hasRequiredImageWarning()}
                    className="primary-root text-white disabled:opacity-50 disabled:cursor-not-allowed flex-1 sm:flex-initial"
                  >
                    ถัดไป
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="primary"
                    onClick={handleSaveData}
                    className="primary-root text-white flex-1 sm:flex-initial"
                  >
                    บันทึก
                  </Button>
                  <Button variant="outline" onClick={handleBackToInspection} className="flex-1 sm:flex-initial">
                    ย้อนกลับ
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-[1070] flex items-center justify-center bg-black bg-opacity-90 p-4">
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 text-white hover:text-gray-300 z-10"
          >
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>

          {/* Previous Button */}
          {lightboxImages.length > 1 && (
            <button
              onClick={() =>
                setLightboxIndex((prev) => (prev > 0 ? prev - 1 : lightboxImages.length - 1))
              }
              className="absolute left-4 text-white hover:text-gray-300"
            >
              <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
          )}

          {/* Image */}
          <div className="max-w-6xl max-h-[90vh] w-full h-full flex items-center justify-center">
            <img
              src={lightboxImages[lightboxIndex]}
              alt={`Image ${lightboxIndex + 1}`}
              className="max-w-full max-h-full object-contain"
            />
          </div>

          {/* Next Button */}
          {lightboxImages.length > 1 && (
            <button
              onClick={() =>
                setLightboxIndex((prev) => (prev < lightboxImages.length - 1 ? prev + 1 : 0))
              }
              className="absolute right-4 text-white hover:text-gray-300"
            >
              <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
          )}

          {/* Image Counter */}
          {lightboxImages.length > 1 && (
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-70 text-white px-4 py-2 rounded-full text-sm">
              {lightboxIndex + 1} / {lightboxImages.length}
            </div>
          )}
        </div>
      )}

      {/* Assign Work Modal */}
      {isAssignModalOpen && selectedTaskForAssign && (
        <div
          className="fixed inset-0 z-[1060] flex items-center justify-center overflow-y-auto p-4"
          style={{ backgroundColor: 'color-mix(in oklab, var(--color-gray-800) 50%, transparent)' }}
        >
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
                  มอบหมายงาน
                </h2>
                <button
                  onClick={handleCloseAssignModal}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {/* Task Information */}
              <div className="mb-6">
                <h3 className="text-lg font-bold text-blue-600 dark:text-blue-400 mb-2">
                  {selectedTaskForAssign.checksheetName}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                  <span className="font-medium">เลขที่ใบงาน PM:</span>{' '}
                  {selectedTaskForAssign.workOrderNo}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <span className="font-medium">อุปกรณ์:</span>{' '}
                  {selectedTaskForAssign.equipmentName.replace('อุปกรณ์ : ', '')}
                </p>
              </div>

              {/* Assignee Dropdown */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  เลือกผู้รับผิดชอบ <span className="text-red-500">*</span>
                </label>
                <Select
                  value={selectedAssignee || undefined}
                  onChange={(value) => setSelectedAssignee(value)}
                  placeholder={isLoadingAssignees ? 'กำลังโหลด...' : 'กรุณาเลือกผู้รับผิดชอบ'}
                  className="w-full"
                  size="large"
                  showSearch
                  loading={isLoadingAssignees}
                  disabled={isLoadingAssignees}
                  getPopupContainer={(trigger) => {
                    // Find the modal container
                    const modal = trigger.closest('[class*="fixed"]');
                    return modal || document.body;
                  }}
                  dropdownStyle={{ zIndex: 1070 }}
                  filterOption={(input, option) =>
                    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                  }
                  options={assignees.map((assignee) => ({
                    value: assignee.running_no,
                    label: assignee.name,
                  }))}
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
              <Button variant="outline" onClick={handleCloseAssignModal}>
                ยกเลิก
              </Button>
              <Button
                variant="primary"
                onClick={handleConfirmAssign}
                className="primary-root text-white"
                disabled={!selectedAssignee}
              >
                บันทึก
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Return Work Modal */}
      {isReturnModalOpen && selectedTaskForReturn && (
        <div
          className="fixed inset-0 z-[1060] flex items-center justify-center overflow-y-auto p-4"
          style={{ backgroundColor: 'color-mix(in oklab, var(--color-gray-800) 50%, transparent)' }}
        >
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">คืนงาน</h2>
                <button
                  onClick={handleCloseReturnModal}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {/* Task Information */}
              <div className="mb-6">
                <h3 className="text-lg font-bold text-blue-600 dark:text-blue-400 mb-2">
                  {selectedTaskForReturn.checksheetName}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                  <span className="font-medium">เลขที่ใบงาน PM:</span>{' '}
                  {selectedTaskForReturn.workOrderNo}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <span className="font-medium">อุปกรณ์:</span>{' '}
                  {selectedTaskForReturn.equipmentName.replace('อุปกรณ์ : ', '')}
                </p>
              </div>

              {/* Return Reason TextArea */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  เหตุผลในการคืนงาน <span className="text-red-500">*</span>
                </label>
                <TextArea
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  placeholder="กรุณากรอกเหตุผลในการคืนงาน..."
                  rows={4}
                  className="w-full"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
              <Button variant="outline" onClick={handleCloseReturnModal}>
                ยกเลิก
              </Button>
              <Button
                variant="primary"
                onClick={handleConfirmReturn}
                className="primary-root text-white"
                disabled={!returnReason.trim()}
              >
                บันทึก
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PMCheckupTodayPage() {
  return <PMPlanCheckupPage />;
}
