'use client';

import React, { useState, useEffect, useCallback } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Toast from '@/components/ui/toast/Toast';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/context/auth/AuthContext';
import callApi, { API_BASE_URL } from '@/services/api';
import {
    LineConfigCard,
    LineStatsSection,
    CustomerSection,
    QRCodeModal,
    CustomerDetailDrawer,
} from '@/components/CS_lineSetting';
import type {
    LineSettings,
    LineSettingsUpdatePayload,
    LineStats,
    Customer,
    LineStatusFilter,
    PageState,
    UIState,
} from '@/components/CS_lineSetting/types';

// ========== Mock Data (ใช้ระหว่างยังไม่มี API จริง) ==========
const MOCK_SETTINGS: LineSettings = {
    company_id: 'COMP001',
    company_name: 'บริษัท ตัวอย่าง จำกัด',
    line_status: 'connected',
    channel_access_token: 'test-channel-access-token-xxxxxxxxxxxx7f3a',
    channel_access_token_masked: 'xxxx...xxxx7f3a',
    liff_id: '1234567890-abcdefgh',
    liff_url: 'https://liff.line.me/1234567890-abcdefgh',
    updated_at: '2026-02-22T14:30:00Z',
};

const MOCK_CUSTOMERS: Customer[] = [
    { id: 1, name: 'สมชาย ทองดี', phone: '081-234-5678', plate: 'กก 1234', line_user_id: 'U1234567890a', verified_at: '2026-02-20T10:00:00Z' },
    { id: 2, name: 'สมหญิง รักสวย', phone: '082-345-6789', plate: 'ขข 5678', line_user_id: null, verified_at: null },
    { id: 3, name: 'วิชัย ใจดี', phone: '083-456-7890', plate: 'คค 9012', line_user_id: 'U1234567890b', verified_at: '2026-02-18T09:15:00Z' },
    { id: 4, name: 'ปราณี ศรีสุข', phone: '084-567-8901', plate: 'งง 3456', line_user_id: null, verified_at: null },
    { id: 5, name: 'สุรศักดิ์ มั่นคง', phone: '085-678-9012', plate: 'จจ 7890', line_user_id: 'U1234567890c', verified_at: '2026-02-15T08:30:00Z' },
    { id: 6, name: 'นิตยา สุขใจ', phone: '086-789-0123', plate: 'ฉฉ 1234', line_user_id: null, verified_at: null },
    { id: 7, name: 'ธนากร รุ่งเรือง', phone: '087-890-1234', plate: 'ชช 5678', line_user_id: 'U1234567890d', verified_at: '2026-02-10T16:45:00Z' },
    { id: 8, name: 'จิราพร แก้วมณี', phone: '088-901-2345', plate: 'ซซ 9012', line_user_id: null, verified_at: null },
    { id: 9, name: 'อภิชาติ พงษ์สวัสดิ์', phone: '089-012-3456', plate: 'ฌฌ 3456', line_user_id: 'U1234567890e', verified_at: '2026-02-05T11:20:00Z' },
    { id: 10, name: 'พรรณี เพ็ชรดี', phone: '090-123-4567', plate: 'ญญ 7890', line_user_id: null, verified_at: null },
    { id: 11, name: 'สุวิทย์ สมบูรณ์', phone: '091-234-5678', plate: 'ฎฎ 1234', line_user_id: 'U1234567890f', verified_at: '2026-01-28T14:00:00Z' },
    { id: 12, name: 'มาลี ดอกไม้', phone: '092-345-6789', plate: 'ฏฏ 5678', line_user_id: null, verified_at: null },
];

const USE_MOCK = true; // เปลี่ยนเป็น false เมื่อมี API จริง

// ================================================================

export default function CSLineSettingPage() {
    const { user } = useAuth();
    const { toast, success, error, hideToast } = useToast();

    // Page State
    const [pageState, setPageState] = useState<PageState>({
        settings: null,
        stats: null,
        customers: [],
        search: '',
        statusFilter: 'all',
        page: 1,
        perPage: 10,
        totalCount: 0,
        loading: false,
        settingsLoading: true,
    });

    // UI State
    const [uiState, setUIState] = useState<UIState>({
        isQRModalOpen: false,
        qrUrl: '',
        selectedCustomer: null,
        isResendModalOpen: false,
    });

    const [copied, setCopied] = useState(false);
    const [qrCopied, setQrCopied] = useState(false);
    const [saving, setSaving] = useState(false);

    // Applied search params (ค่าที่ใช้จริงในการค้นหา - อัพเดตเฉพาะตอนกดปุ่มค้นหา)
    const [appliedSearch, setAppliedSearch] = useState('');
    const [appliedStatusFilter, setAppliedStatusFilter] = useState<LineStatusFilter>('all');

    // ========== Fetch Functions ==========

    const fetchSettings = useCallback(async () => {
        setPageState((prev) => ({ ...prev, settingsLoading: true }));
        try {
            if (USE_MOCK) {
                // Mock delay
                await new Promise((r) => setTimeout(r, 500));
                const companyId = user?.company_id || MOCK_SETTINGS.company_id;
                const companyName = user?.company_name || MOCK_SETTINGS.company_name;
                setPageState((prev) => ({
                    ...prev,
                    settings: { ...MOCK_SETTINGS, company_id: companyId, company_name: companyName },
                    settingsLoading: false,
                }));
            } else {
                const res = await callApi<{ data: LineSettings }>(
                    `${API_BASE_URL}/v1/company/line/settings`,
                    'GET'
                );
                setPageState((prev) => ({
                    ...prev,
                    settings: res.data,
                    settingsLoading: false,
                }));
            }
        } catch (err) {
            console.error('Failed to fetch settings:', err);
            error('ไม่สามารถโหลดข้อมูลการตั้งค่า LINE ได้');
            setPageState((prev) => ({ ...prev, settingsLoading: false }));
        }
    }, [user, error]);

    const fetchCustomers = useCallback(async () => {
        setPageState((prev) => ({ ...prev, loading: true }));
        try {
            if (USE_MOCK) {
                await new Promise((r) => setTimeout(r, 400));

                let filtered = [...MOCK_CUSTOMERS];

                // Search filter (ใช้ appliedSearch แทน pageState.search)
                if (appliedSearch) {
                    const s = appliedSearch.toLowerCase();
                    filtered = filtered.filter(
                        (c) =>
                            c.name.toLowerCase().includes(s) ||
                            c.phone.replace(/-/g, '').includes(s.replace(/-/g, ''))
                    );
                }

                // Status filter (ใช้ appliedStatusFilter แทน pageState.statusFilter)
                if (appliedStatusFilter === 'linked') {
                    filtered = filtered.filter((c) => c.line_user_id !== null);
                } else if (appliedStatusFilter === 'not_linked') {
                    filtered = filtered.filter((c) => c.line_user_id === null);
                }

                const totalCount = filtered.length;
                const start = (pageState.page - 1) * pageState.perPage;
                const paged = filtered.slice(start, start + pageState.perPage);

                const linked = MOCK_CUSTOMERS.filter((c) => c.line_user_id !== null).length;
                const stats: LineStats = {
                    total_customers: MOCK_CUSTOMERS.length,
                    linked,
                    not_linked: MOCK_CUSTOMERS.length - linked,
                    last_sync: '2026-02-23T08:00:00Z',
                };

                setPageState((prev) => ({
                    ...prev,
                    customers: paged,
                    totalCount,
                    stats,
                    loading: false,
                }));
            } else {
                const query = new URLSearchParams({
                    page: String(pageState.page),
                    per_page: String(pageState.perPage),
                    search: appliedSearch,
                    status: appliedStatusFilter,
                });

                const res = await callApi<{
                    data: Customer[];
                    total: number;
                    stats: LineStats;
                }>(`${API_BASE_URL}/v1/company/customers?${query.toString()}`, 'GET');

                setPageState((prev) => ({
                    ...prev,
                    customers: res.data,
                    totalCount: res.total,
                    stats: res.stats,
                    loading: false,
                }));
            }
        } catch (err) {
            console.error('Failed to fetch customers:', err);
            error('ไม่สามารถโหลดข้อมูลลูกค้าได้');
            setPageState((prev) => ({ ...prev, loading: false }));
        }
    }, [pageState.page, pageState.perPage, appliedSearch, appliedStatusFilter, error]);

    // ========== Effects ==========

    useEffect(() => {
        fetchSettings();
    }, [fetchSettings]);

    useEffect(() => {
        fetchCustomers();
    }, [fetchCustomers]);

    // ========== Handlers ==========

    const getLiffUrl = useCallback(
        (companyId?: string) => {
            const cid = companyId || pageState.settings?.company_id || '';
            const liffId = pageState.settings?.liff_id || '';
            return `https://liff.line.me/${liffId}?company_id=${cid}`;
        },
        [pageState.settings]
    );

    const handleCopyLiffLink = useCallback(async () => {
        const url = getLiffUrl();
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            success('คัดลอก LIFF Link สำเร็จ');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            error('ไม่สามารถคัดลอกได้');
        }
    }, [getLiffUrl, success, error]);

    const handleGenerateQR = useCallback(() => {
        const url = getLiffUrl();
        setUIState((prev) => ({ ...prev, isQRModalOpen: true, qrUrl: url }));
    }, [getLiffUrl]);

    const handleRegenerateLiff = useCallback(async () => {
        if (!confirm('คุณต้องการสร้าง LIFF ใหม่หรือไม่? ลิงก์เดิมจะไม่สามารถใช้งานได้')) return;
        try {
            if (!USE_MOCK) {
                await callApi(`${API_BASE_URL}/v1/liff/regenerate`, 'POST');
            }
            success('สร้าง LIFF ใหม่สำเร็จ');
            fetchSettings();
        } catch {
            error('ไม่สามารถสร้าง LIFF ใหม่ได้');
        }
    }, [success, error, fetchSettings]);

    const handleUpdateSettings = useCallback(async (payload: LineSettingsUpdatePayload) => {
        setSaving(true);
        try {
            if (USE_MOCK) {
                await new Promise((r) => setTimeout(r, 600));
                // Update local state with new values
                setPageState((prev) => ({
                    ...prev,
                    settings: prev.settings ? {
                        ...prev.settings,
                        channel_access_token: payload.channel_access_token,
                        channel_access_token_masked: payload.channel_access_token
                            ? `${payload.channel_access_token.slice(0, 4)}...${payload.channel_access_token.slice(-4)}`
                            : '',
                        liff_id: payload.liff_id,
                        liff_url: payload.liff_id ? `https://liff.line.me/${payload.liff_id}` : '',
                        updated_at: new Date().toISOString(),
                    } : null,
                }));
            } else {
                await callApi(`${API_BASE_URL}/v1/company/line/settings`, 'PUT', payload);
                fetchSettings();
            }
            success('บันทึกการตั้งค่า LINE สำเร็จ');
        } catch (err) {
            console.error('Failed to update settings:', err);
            error('ไม่สามารถบันทึกการตั้งค่าได้');
            throw err; // Re-throw so LineConfigCard knows save failed
        } finally {
            setSaving(false);
        }
    }, [success, error, fetchSettings]);

    const handleSearchChange = useCallback((value: string) => {
        setPageState((prev) => ({ ...prev, search: value }));
    }, []);

    const handleStatusFilterChange = useCallback((filter: LineStatusFilter) => {
        setPageState((prev) => ({ ...prev, statusFilter: filter }));
    }, []);

    // กดปุ่ม "ค้นหา" → apply ค่า search + filter แล้ว fetch
    const handleSearch = useCallback(() => {
        setAppliedSearch(pageState.search);
        setAppliedStatusFilter(pageState.statusFilter);
        setPageState((prev) => ({ ...prev, page: 1 }));
    }, [pageState.search, pageState.statusFilter]);

    // กดปุ่ม "ล้างค่า" → clear ทุกอย่างแล้ว fetch
    const handleReset = useCallback(() => {
        setPageState((prev) => ({ ...prev, search: '', statusFilter: 'all', page: 1 }));
        setAppliedSearch('');
        setAppliedStatusFilter('all');
    }, []);

    const handlePageChange = useCallback((newPage: number) => {
        setPageState((prev) => ({ ...prev, page: newPage }));
    }, []);

    const handlePerPageChange = useCallback((newPerPage: number) => {
        setPageState((prev) => ({ ...prev, perPage: newPerPage, page: 1 }));
    }, []);

    const handleCopyCustomerLiffLink = useCallback(
        async (customer: Customer) => {
            const url = getLiffUrl();
            try {
                await navigator.clipboard.writeText(url);
                success(`คัดลอก LIFF Link สำหรับ ${customer.name} สำเร็จ`);
            } catch {
                error('ไม่สามารถคัดลอกได้');
            }
        },
        [getLiffUrl, success, error]
    );

    const handleResendLink = useCallback(
        async (customer: Customer) => {
            try {
                if (!USE_MOCK) {
                    await callApi(
                        `${API_BASE_URL}/v1/company/customers/${customer.id}/resend-link`,
                        'POST'
                    );
                }
                success(`ส่งลิงก์ให้ ${customer.name} สำเร็จ`);
            } catch {
                error('ไม่สามารถส่งลิงก์ได้');
            }
        },
        [success, error]
    );

    const handleViewCustomer = useCallback((customer: Customer) => {
        setUIState((prev) => ({ ...prev, selectedCustomer: customer }));
    }, []);

    const handleCloseDrawer = useCallback(() => {
        setUIState((prev) => ({ ...prev, selectedCustomer: null }));
    }, []);

    const handleExportCSV = useCallback(() => {
        const dataToExport = USE_MOCK ? MOCK_CUSTOMERS : pageState.customers;
        const headers = ['ชื่อ', 'เบอร์โทร', 'ทะเบียนรถ', 'LINE Status', 'Verified At'];
        const rows = dataToExport.map((c) => [
            c.name,
            c.phone,
            c.plate,
            c.line_user_id ? 'Linked' : 'Not Linked',
            c.verified_at || '-',
        ]);

        const csvContent = [headers, ...rows]
            .map((row) => row.map((cell) => `"${cell}"`).join(','))
            .join('\n');

        const BOM = '\uFEFF';
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `customers_line_status_${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        success('Export CSV สำเร็จ');
    }, [pageState.customers, success]);

    const handleQRCopy = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(uiState.qrUrl);
            setQrCopied(true);
            success('คัดลอก URL สำเร็จ');
            setTimeout(() => setQrCopied(false), 2000);
        } catch {
            error('ไม่สามารถคัดลอกได้');
        }
    }, [uiState.qrUrl, success, error]);

    // ========== Render ==========

    return (
        <div>
            <PageBreadCrumb
                pageTitle="LINE Notification Settings"
                pageName={['Customer Service', 'LINE Setting']}
                paths={['/CustomerService', '']}
            />

            <div className="space-y-6 mt-6">
                {/* Section 1: LINE Config Card */}
                <LineConfigCard
                    settings={pageState.settings}
                    loading={pageState.settingsLoading}
                    onCopyLiffLink={handleCopyLiffLink}
                    onGenerateQR={handleGenerateQR}
                    onRegenerateLiff={handleRegenerateLiff}
                    onUpdateSettings={handleUpdateSettings}
                    copied={copied}
                    saving={saving}
                />

                {/* Section 2: Stats Summary */}
                <LineStatsSection stats={pageState.stats} loading={pageState.loading && !pageState.stats} />

                {/* Section 3: Customer Table */}
                <CustomerSection
                    customers={pageState.customers}
                    totalCount={pageState.totalCount}
                    loading={pageState.loading}
                    search={pageState.search}
                    onSearchChange={handleSearchChange}
                    statusFilter={pageState.statusFilter}
                    onStatusFilterChange={handleStatusFilterChange}
                    onSearch={handleSearch}
                    onReset={handleReset}
                    page={pageState.page}
                    perPage={pageState.perPage}
                    onPageChange={handlePageChange}
                    onPerPageChange={handlePerPageChange}
                    onCopyLiffLink={handleCopyCustomerLiffLink}
                    onResendLink={handleResendLink}
                    onView={handleViewCustomer}
                    onExportCSV={handleExportCSV}
                    liffBaseUrl={getLiffUrl()}
                />
            </div>

            {/* QR Code Modal */}
            <QRCodeModal
                isOpen={uiState.isQRModalOpen}
                onClose={() => setUIState((prev) => ({ ...prev, isQRModalOpen: false }))}
                url={uiState.qrUrl}
                companyName={pageState.settings?.company_name || ''}
                copied={qrCopied}
                onCopy={handleQRCopy}
            />

            {/* Customer Detail Drawer */}
            <CustomerDetailDrawer
                customer={uiState.selectedCustomer}
                isOpen={uiState.selectedCustomer !== null}
                onClose={handleCloseDrawer}
            />

            {/* Toast */}
            <Toast show={toast.show} message={toast.message} type={toast.type} onClose={hideToast} />
        </div>
    );
}
