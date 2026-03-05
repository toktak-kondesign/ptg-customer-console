'use client';

import React, { useState, useEffect } from 'react';
import { LineSettings, LineSettingsUpdatePayload } from './types';
import { FiCopy, FiCheck, FiEdit2, FiSave, FiX, FiEye, FiEyeOff } from 'react-icons/fi';
import { BsQrCode } from 'react-icons/bs';
// import Badge from '@/components/ui/badge/Badge';

interface LineConfigCardProps {
    companyID: string;
    companyName: string;
    settings: LineSettings | null;
    loading: boolean;
    onCopyLiffLink: () => void;
    onCopyEndpointUrl: () => void;
    onGenerateQR: () => void;
    onUpdateSettings: (payload: LineSettingsUpdatePayload) => Promise<void>;
    endpointCopied?: boolean;
    copied: boolean;
    saving?: boolean;
}

const LineConfigCard: React.FC<LineConfigCardProps> = ({
    companyID,
    companyName,
    settings,
    loading,
    onCopyLiffLink,
    onCopyEndpointUrl,
    onGenerateQR,
    onUpdateSettings,
    copied,
    endpointCopied = false,
    saving = false,
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editLineOaId, setEditLineOaId] = useState('');
    const [editToken, setEditToken] = useState('');
    const [editLiffId, setEditLiffId] = useState('');
    const [editLiffUrl, setEditLiffUrl] = useState('');
    const [showToken, setShowToken] = useState(false);

    // Sync edit fields when settings change
    useEffect(() => {
        if (settings) {
            setEditLineOaId(settings?.lineOaId || '');
            setEditToken(settings?.ChannelAccessToken || '');
            setEditLiffId(settings?.LIFFID || '');
            setEditLiffUrl(settings?.LIFFURL || '');
        }
    }, [settings]);

    const handleStartEdit = () => {
        if (settings) {
            setEditLineOaId(settings?.lineOaId || '');
            setEditToken(settings?.ChannelAccessToken || '');
            setEditLiffId(settings?.LIFFID || '');
            setEditLiffUrl(settings?.LIFFURL || '');
        }
        setIsEditing(true);
    };

    const handleCancelEdit = () => {
        setIsEditing(false);
        setShowToken(false);
        if (settings) {
            setEditLineOaId(settings?.lineOaId || '');
            setEditToken(settings?.ChannelAccessToken || '');
            setEditLiffId(settings?.LIFFID || '');
            setEditLiffUrl(settings?.LIFFURL || '');
        }
    };

    const handleSave = async () => {
        await onUpdateSettings({
            lineOaId: editLineOaId.trim(),
            ChannelAccessToken: editToken.trim(),
            LIFFID: editLiffId.trim(),
            LIFFURL: editLiffUrl.trim(),
        });
        setIsEditing(false);
        setShowToken(false);
    };

    if (loading) {
        return (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6 animate-pulse">
                <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-4"></div>
                <div className="space-y-3">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3"></div>
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                </div>
            </div>
        );
    }

    // if (!settings) {
    //     return (
    //         <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6">
    //             <p className="text-gray-500 dark:text-gray-400 text-center">ไม่พบข้อมูลการตั้งค่า LINE</p>
    //         </div>
    //     );
    // }

    // Build URLs
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const customerLineConfirmUrl = `${baseUrl}/CustomerlineConfirm/${companyID}`;
    const liffFullUrl = settings?.LIFFURL || '(ยังไม่ได้ตั้งค่า LIFF URL)';

    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
                        <svg viewBox="0 0 24 24" className="w-6 h-6 text-green-600" fill="currentColor">
                            <path d="M12 2C6.48 2 2 5.82 2 10.5c0 2.82 1.63 5.33 4.18 6.97l-.54 3.2a.5.5 0 00.73.54l3.73-2.06c.6.1 1.24.15 1.9.15 5.52 0 10-3.82 10-8.5S17.52 2 12 2z" />
                        </svg>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-800 dark:text-white">LINE OA Configuration</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{companyName}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {/* <Badge
                        variant="light"
                        color={settings?.line_status === 'connected' ? 'success' : 'error'}
                        size="sm"
                    >
                        {settings?.line_status === 'connected' ? 'Connected' : 'Not Connected'}
                    </Badge> */}
                    {!isEditing && (
                        <button
                            onClick={handleStartEdit}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg text-amber-600 bg-amber-50 hover:bg-amber-100 dark:text-amber-400 dark:bg-amber-900/20 dark:hover:bg-amber-900/40 transition-colors"
                        >
                            <FiEdit2 className="w-3.5 h-3.5" />
                            แก้ไข
                        </button>
                    )}
                </div>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {/* LINE OA ID */}
                {isEditing ? (
                    <EditableItem
                        label="LINE OA ID"
                        value={editLineOaId}
                        onChange={setEditLineOaId}
                        placeholder="กรอก LINE OA ID เช่น @xxxxx"
                    />
                ) : (
                    <InfoItem label="LINE OA ID" value={settings?.lineOaId || '(ยังไม่ได้ตั้งค่า)'} mono />
                )}

                {/* Channel Access Token */}
                {isEditing ? (
                    <EditableItem
                        label="Channel Access Token"
                        value={editToken}
                        onChange={setEditToken}
                        placeholder="กรอก Channel Access Token"
                        type={showToken ? 'text' : 'password'}
                        rightIcon={
                            <button
                                type="button"
                                onClick={() => setShowToken(!showToken)}
                                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            >
                                {showToken ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                            </button>
                        }
                    />
                ) : (
                    <InfoItem label="Channel Access Token" value={settings?.ChannelAccessToken || '(ยังไม่ได้ตั้งค่า)'} mono />
                )}

                {/* LIFF ID */}
                {isEditing ? (
                    <EditableItem
                        label="LIFF ID"
                        value={editLiffId}
                        onChange={setEditLiffId}
                        placeholder="กรอก LIFF ID เช่น 1234567890-abcdefgh"
                    />
                ) : (
                    <InfoItem label="LIFF ID" value={settings?.LIFFID || '(ยังไม่ได้ตั้งค่า)'} mono />
                )}

                {/* LIFF URL */}
                <div className="md:col-span-2">
                    {isEditing ? (
                        <EditableItem
                            label="LIFF URL"
                            value={editLiffUrl}
                            onChange={setEditLiffUrl}
                            placeholder="กรอก LIFF URL เช่น https://liff.line.me/1234567890-abcdefgh"
                        />
                    ) : (
                        <InfoItem label="LIFF URL" value={liffFullUrl} mono />
                    )}
                </div>

                {/* Endpoint URL with copy */}
                <div className="md:col-span-2">
                    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-1">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Endpoint URL</p>
                            <button
                                onClick={onCopyEndpointUrl}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md text-brand-600 bg-brand-50 hover:bg-brand-100 dark:text-brand-400 dark:bg-brand-900/20 dark:hover:bg-brand-900/40 transition-colors"
                            >
                                {endpointCopied ? <FiCheck className="w-3 h-3" /> : <FiCopy className="w-3 h-3" />}
                                {endpointCopied ? 'Copied!' : 'Copy'}
                            </button>
                        </div>
                        <p className="text-sm text-gray-800 dark:text-gray-200 truncate font-mono" title={customerLineConfirmUrl}>
                            {customerLineConfirmUrl}
                        </p>
                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
                            * กรุณา Copy URL นี้ไปใส่ในช่อง Endpoint URL ตอนสร้าง LIFF
                        </p>
                    </div>
                </div>
            </div>

            {/* Edit mode actions */}
            {isEditing && (
                <div className="flex gap-3 mb-4 border-b border-gray-200 dark:border-gray-700 pb-4">
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        {saving ? (
                            <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24">
                                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" opacity="0.25" />
                                <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" opacity="0.75" />
                            </svg>
                        ) : (
                            <FiSave className="w-4 h-4" />
                        )}
                        {saving ? 'กำลังบันทึก...' : 'บันทึก'}
                    </button>
                    <button
                        onClick={handleCancelEdit}
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 ring-1 ring-inset ring-gray-300 dark:ring-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 transition-colors"
                    >
                        <FiX className="w-4 h-4" />
                        ยกเลิก
                    </button>
                </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap gap-3">
                <button
                    onClick={onCopyLiffLink}
                    disabled={!settings?.LIFFID}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    {copied ? <FiCheck className="w-4 h-4" /> : <FiCopy className="w-4 h-4" />}
                    {copied ? 'Copied!' : 'Copy LIFF Link'}
                </button>
                <button
                    onClick={onGenerateQR}
                    disabled={!settings?.LIFFID}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 ring-1 ring-inset ring-gray-300 dark:ring-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    <BsQrCode className="w-4 h-4" />
                    Generate QR
                </button>
            </div>

            {/* Last updated */}
            {settings?.updated_at && (
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-4">
                    อัพเดทล่าสุด: {new Date(settings?.updated_at).toLocaleString('th-TH')}
                </p>
            )}
        </div>
    );
};

interface InfoItemProps {
    label: string;
    value: string;
    mono?: boolean;
}

const InfoItem: React.FC<InfoItemProps> = ({ label, value, mono }) => (
    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</p>
        <p
            className={`text-sm text-gray-800 dark:text-gray-200 truncate ${mono ? 'font-mono' : ''}`}
            title={value}
        >
            {value}
        </p>
    </div>
);

interface EditableItemProps {
    label: string;
    value: string;
    onChange: (val: string) => void;
    placeholder?: string;
    type?: string;
    rightIcon?: React.ReactNode;
}

const EditableItem: React.FC<EditableItemProps> = ({ label, value, onChange, placeholder, type = 'text', rightIcon }) => (
    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</p>
        <div className="flex items-center gap-2">
            <input
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="flex-1 text-sm font-mono text-gray-800 dark:text-gray-200 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            />
            {rightIcon}
        </div>
    </div>
);

export default LineConfigCard;
