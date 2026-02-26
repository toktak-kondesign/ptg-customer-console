'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Toast from '@/components/ui/toast/Toast';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/context/auth/AuthContext';
import callApi, { API_BASE_URL } from '@/services/api';
import { statusCount } from '@/components/CS_lineSetting/types';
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
    Customer,
    LineStatusFilter,
    PageState,
    UIState,
} from '@/components/CS_lineSetting/types';


export default function CSLineSettingPage() {
    const { user } = useAuth();
    const { toast, success, error, hideToast } = useToast();

    // Page State
    const [pageState, setPageState] = useState<PageState>({
        settings: null,
        stats: null,
        customers: [],
        search: '',
        statusFilter: '',
        page: 1,
        perPage: 10,
        totalCount: 0,
        loading: false,
        settingsLoading: true,
    });

    const [statusCounts, setStatusCounts] = useState<statusCount[]>([]);
    const [countByCompany, setCountByCompany] = useState<number>(0);

    // UI State
    const [uiState, setUIState] = useState<UIState>({
        isQRModalOpen: false,
        qrUrl: '',
        selectedCustomer: null,
        isResendModalOpen: false,
    });

    const [copied, setCopied] = useState(false);
    const [qrCopied, setQrCopied] = useState(false);
    const [endpointCopied, setEndpointCopied] = useState(false);
    const [saving, setSaving] = useState(false);

    // Applied search params (ค่าที่ใช้จริงในการค้นหา - อัพเดตเฉพาะตอนกดปุ่มค้นหา)
    const [appliedSearch, setAppliedSearch] = useState('');
    const [appliedStatusFilter, setAppliedStatusFilter] = useState<LineStatusFilter>('');

    // ========== Fetch Functions ==========

    const fetchSettings = useCallback(async () => {
        setPageState((prev) => ({ ...prev, settingsLoading: true }));
        try {
            const res = await callApi<{ data: LineSettings }>(
                `${API_BASE_URL}/v1/companys/lineSetting`,
                'GET'
            );
            setPageState((prev) => ({
                ...prev,
                settings: res.data ?? null,
                settingsLoading: false,
            }));
        } catch (err) {
            console.error('Failed to fetch settings:', err);
            error('ไม่สามารถโหลดข้อมูลการตั้งค่า LINE ได้');
            setPageState((prev) => ({ ...prev, settingsLoading: false }));
        }
    }, [user, error]);

    const fetchCustomers = useCallback(async () => {
        if (!user?.company_id) return;
        setPageState((prev) => ({ ...prev, loading: true }));
        try {

            const query = new URLSearchParams({
                page: String(pageState.page),
                per_page: String(pageState.perPage),
                search: appliedSearch,
                LineStatus: String(appliedStatusFilter),
            });
            const company_id = user?.company_id || '';
            const res = await callApi<{
                data: Customer[];
                total: number;
                page: number;
                perPage: number;
                statusCount: statusCount[];
                countByCompany: number;
            }>(`${API_BASE_URL}/v1/CustomerService/posCustomersLine/${company_id}?${query.toString()}`, 'GET');

            setPageState((prev) => ({
                ...prev,
                customers: res.data,
                totalCount: res.total,
                loading: false,
            }));
            setStatusCounts(res.statusCount);
            setCountByCompany(res.countByCompany);
        } catch (err) {
            console.error('Failed to fetch customers:', err);
            error('ไม่สามารถโหลดข้อมูลลูกค้าได้');
            setPageState((prev) => ({ ...prev, loading: false }));
        }
    }, [pageState.page, pageState.perPage, appliedSearch, appliedStatusFilter, error, user?.company_id]);

    // ========== Effects ==========

    useEffect(() => {
        fetchSettings();
    }, [fetchSettings]);

    useEffect(() => {
        fetchCustomers();
    }, [fetchCustomers]);

    // ========== Handlers ==========

    const getLiffUrl = useMemo(() => {
        const liffId = pageState.settings?.LIFFID;
        return liffId
            ? `https://liff.line.me/${liffId}`
            : '';
    }, [pageState.settings?.LIFFID]);

    const handleCopyLiffLink = useCallback(async () => {
        if (!getLiffUrl) return;
        try {
            await navigator.clipboard.writeText(getLiffUrl);
            setCopied(true);
            success('คัดลอก LIFF Link สำเร็จ');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            error('ไม่สามารถคัดลอกได้');
        }
    }, [getLiffUrl, success, error]);

    const handleGenerateQR = useCallback(() => {
        if (!getLiffUrl) return;
        setUIState((prev) => ({ ...prev, isQRModalOpen: true, qrUrl: getLiffUrl }));
    }, [getLiffUrl]);

    const handleCopyEndpointUrl = useCallback(async () => {
        const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
        const companyId = user?.company_id || '';
        const url = `${baseUrl}/CustomerlineConfirm/${companyId}`;
        try {
            await navigator.clipboard.writeText(url);
            setEndpointCopied(true);
            success('คัดลอก Endpoint URL สำเร็จ');
            setTimeout(() => setEndpointCopied(false), 2000);
        } catch {
            error('ไม่สามารถคัดลอกได้');
        }
    }, [user, success, error]);

    const handleUpdateSettings = useCallback(async (payload: LineSettingsUpdatePayload) => {
        setSaving(true);
        try {
            await callApi(`${API_BASE_URL}/v1/companys/lineSettings`, 'POST', payload);
            fetchSettings();
            success('บันทึกการตั้งค่า LINE สำเร็จ');
        } catch (err) {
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
        setPageState((prev) => ({ ...prev, search: '', statusFilter: '', page: 1 }));
        setAppliedSearch('');
        setAppliedStatusFilter('');
    }, []);

    const handlePageChange = useCallback((newPage: number) => {
        setPageState((prev) => ({ ...prev, page: newPage }));
    }, []);

    const handlePerPageChange = useCallback((newPerPage: number) => {
        setPageState((prev) => ({ ...prev, perPage: newPerPage, page: 1 }));
    }, []);

    const handleViewCustomer = useCallback((customer: Customer) => {
        setUIState((prev) => ({ ...prev, selectedCustomer: customer }));
    }, []);

    const handleCloseDrawer = useCallback(() => {
        setUIState((prev) => ({ ...prev, selectedCustomer: null }));
    }, []);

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
                    companyID={user?.company_id || ''}
                    companyName={user?.company_name || ''}
                    settings={pageState.settings}
                    loading={pageState.settingsLoading}
                    onCopyLiffLink={handleCopyLiffLink}
                    onCopyEndpointUrl={handleCopyEndpointUrl}
                    onGenerateQR={handleGenerateQR}
                    onUpdateSettings={handleUpdateSettings}
                    copied={copied}
                    endpointCopied={endpointCopied}
                    saving={saving}
                />

                {/* Section 2: Stats Summary */}
                <LineStatsSection stats={statusCounts} total={countByCompany} loading={pageState.loading && statusCounts.length === 0} />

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
                    onView={handleViewCustomer}
                    liffBaseUrl={getLiffUrl}
                />
            </div>

            {/* QR Code Modal */}
            <QRCodeModal
                isOpen={uiState.isQRModalOpen}
                onClose={() => setUIState((prev) => ({ ...prev, isQRModalOpen: false }))}
                url={uiState.qrUrl}
                companyName={user?.company_name || ''}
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
