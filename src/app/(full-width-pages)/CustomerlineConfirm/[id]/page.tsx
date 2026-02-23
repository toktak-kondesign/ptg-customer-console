'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import { FiPhone, FiMail, FiMapPin, FiCheckCircle, FiAlertCircle, FiLoader } from 'react-icons/fi';
import { BsBuilding } from 'react-icons/bs';
import { API_BASE_URL } from '@/services/api';

// ============ Types ============

interface CompanyInfo {
    company_id: string;
    company_name: string;
    logo: string;
    email: string;
    phone: string;
    address: string;
}

type ConfirmStep = 'info' | 'verify' | 'success' | 'error';

// ============ Mock ============

const MOCK_COMPANIES: Record<string, CompanyInfo> = {
    'CA4F6714-E233-49F5-AE8B-DB6DCF6D68A3': {
        company_id: 'CA4F6714-E233-49F5-AE8B-DB6DCF6D68A3',
        company_name: 'บริษัท ตัวอย่าง จำกัด',
        logo: '/images/logo/logo.png',
        email: 'contact@example.co.th',
        phone: '02-123-4567',
        address: '123 ถนนสุขุมวิท แขวงคลองตัน เขตคลองเตย กรุงเทพฯ 10110',
    },
};

const USE_MOCK = false; // Set to true to use mock data instead of real API calls

// ============ Main Page ============

export default function CustomerlineConfirmPage() {
    const params = useParams();
    const companyId = params?.id as string;

    const [company, setCompany] = useState<CompanyInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState(false);

    const [step, setStep] = useState<ConfirmStep>('info');
    const [phone, setPhone] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [verifyError, setVerifyError] = useState('');

    // Fetch company info
    const fetchCompany = useCallback(async () => {
        setLoading(true);
        setFetchError(false);
        try {
            if (USE_MOCK) {
                await new Promise((r) => setTimeout(r, 500));
                const data = MOCK_COMPANIES[companyId];
                if (data) {
                    setCompany(data);
                } else {
                    setFetchError(true);
                }
            } else {
                const res = await fetch(API_BASE_URL + `/line/company/${companyId}`);
                if (!res.ok) throw new Error('Not found');
                const json = await res.json();
                console.log('Fetched company data:', json);
                setCompany(json.data);
            }
        } catch {
            setFetchError(true);
        } finally {
            setLoading(false);
        }
    }, [companyId]);

    useEffect(() => {
        if (companyId) fetchCompany();
    }, [companyId, fetchCompany]);

    // Phone verify
    const handleVerify = async () => {
        const cleaned = phone.replace(/[^0-9]/g, '');
        if (cleaned.length < 9 || cleaned.length > 10) {
            setVerifyError('กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (9-10 หลัก)');
            return;
        }

        setVerifying(true);
        setVerifyError('');
        try {
            if (USE_MOCK) {
                await new Promise((r) => setTimeout(r, 800));
                // Mock: success if phone starts with 08 or 09
                if (cleaned.startsWith('08') || cleaned.startsWith('09') || cleaned.startsWith('06')) {
                    setStep('success');
                } else {
                    setVerifyError('ไม่พบเบอร์โทรศัพท์นี้ในระบบ กรุณาตรวจสอบอีกครั้ง');
                }
            } else {
                const res = await fetch(`/public/company/${companyId}/verify-phone`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ phone: cleaned }),
                });
                if (!res.ok) {
                    const err = await res.json();
                    setVerifyError(err.message || 'ไม่พบเบอร์โทรศัพท์นี้ในระบบ');
                    return;
                }
                setStep('success');
            }
        } catch {
            setVerifyError('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
        } finally {
            setVerifying(false);
        }
    };

    // ============ Loading State ============
    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
                    <div className="animate-spin w-10 h-10 border-4 border-green-500 border-t-transparent rounded-full mx-auto mb-4" />
                    <p className="text-gray-600">กำลังโหลดข้อมูล...</p>
                </div>
            </div>
        );
    }

    // ============ Error / Not Found ============
    if (fetchError || !company) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
                    <FiAlertCircle className="w-14 h-14 text-red-500 mx-auto mb-4" />
                    <h2 className="text-xl font-semibold text-gray-800 mb-2">ไม่พบข้อมูลบริษัท</h2>
                    <p className="text-gray-500 text-sm">
                        ลิงก์อาจไม่ถูกต้องหรือหมดอายุ กรุณาติดต่อเจ้าหน้าที่
                    </p>
                </div>
            </div>
        );
    }

    // ============ Success Step ============
    if (step === 'success') {
        return (
            <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <FiCheckCircle className="w-12 h-12 text-green-500" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">ยืนยันสำเร็จ!</h2>
                    <p className="text-gray-500 text-sm mb-6">
                        เบอร์โทรศัพท์ของคุณได้รับการยืนยันเรียบร้อยแล้ว
                        <br />คุณจะได้รับการแจ้งเตือนผ่าน LINE จาก <strong>{company.company_name}</strong>
                    </p>
                    <div className="bg-green-50 rounded-xl p-4">
                        <p className="text-green-700 text-sm font-medium">
                            คุณสามารถปิดหน้านี้ได้
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    // ============ Main Content ============
    return (
        <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-lg max-w-md w-full overflow-hidden">
                {/* Header with LINE branding */}
                <div className="bg-[#06C755] p-6 text-center">
                    <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-md overflow-hidden">
                        {company.logo ? (
                            <Image
                                src={`${API_BASE_URL}public/uploads/company/${company.logo}`}
                                alt={company.company_name}
                                width={64}
                                height={64}
                                className="object-contain"
                                onError={(e) => {
                                    // Fallback to icon if image fails
                                    const target = e.target as HTMLImageElement;
                                    target.style.display = 'none';
                                    target.parentElement!.innerHTML = '<svg class="w-10 h-10 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>';
                                }}
                            />
                        ) : (
                            <BsBuilding className="w-10 h-10 text-green-600" />
                        )}
                    </div>
                    <h1 className="text-xl font-bold text-white">{company.company_name}</h1>
                    <p className="text-green-100 text-sm mt-1">LINE Notification Service</p>
                </div>

                {/* Company Info */}
                <div className="p-6">
                    {step === 'info' && (
                        <>
                            <h2 className="text-lg font-semibold text-gray-800 mb-4">ข้อมูลหน่วยงาน</h2>

                            <div className="space-y-3 mb-6">
                                {company.email && (
                                    <InfoRow icon={<FiMail className="w-4 h-4" />} label="อีเมล" value={company.email} />
                                )}
                                {company.phone && (
                                    <InfoRow icon={<FiPhone className="w-4 h-4" />} label="เบอร์โทร" value={company.phone} />
                                )}
                                {company.address && (
                                    <InfoRow icon={<FiMapPin className="w-4 h-4" />} label="ที่อยู่" value={company.address} />
                                )}
                            </div>

                            <button
                                onClick={() => setStep('verify')}
                                className="w-full py-3 px-4 bg-[#06C755] text-white font-medium rounded-xl hover:bg-[#05b34d] transition-colors text-sm"
                            >
                                ยืนยันตัวตนเพื่อรับการแจ้งเตือน
                            </button>
                        </>
                    )}

                    {step === 'verify' && (
                        <>
                            <h2 className="text-lg font-semibold text-gray-800 mb-2">ยืนยันตัวตน</h2>
                            <p className="text-gray-500 text-sm mb-6">
                                กรุณากรอกเบอร์โทรศัพท์ที่ลงทะเบียนไว้กับ <strong>{company.company_name}</strong>
                            </p>

                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    เบอร์โทรศัพท์
                                </label>
                                <div className="relative">
                                    <FiPhone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                                    <input
                                        type="tel"
                                        inputMode="numeric"
                                        value={phone}
                                        onChange={(e) => {
                                            setPhone(e.target.value);
                                            setVerifyError('');
                                        }}
                                        placeholder="0812345678"
                                        maxLength={12}
                                        className="w-full pl-10 pr-4 py-3 text-base border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleVerify();
                                        }}
                                    />
                                </div>
                                {verifyError && (
                                    <p className="mt-2 text-sm text-red-500 flex items-center gap-1">
                                        <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                                        {verifyError}
                                    </p>
                                )}
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => {
                                        setStep('info');
                                        setPhone('');
                                        setVerifyError('');
                                    }}
                                    className="flex-1 py-3 px-4 bg-gray-100 text-gray-700 font-medium rounded-xl hover:bg-gray-200 transition-colors text-sm"
                                >
                                    ย้อนกลับ
                                </button>
                                <button
                                    onClick={handleVerify}
                                    disabled={verifying || !phone.trim()}
                                    className="flex-1 py-3 px-4 bg-[#06C755] text-white font-medium rounded-xl hover:bg-[#05b34d] disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm flex items-center justify-center gap-2"
                                >
                                    {verifying ? (
                                        <>
                                            <FiLoader className="w-4 h-4 animate-spin" />
                                            กำลังตรวจสอบ...
                                        </>
                                    ) : (
                                        'ยืนยัน'
                                    )}
                                </button>
                            </div>
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="border-t border-gray-100 px-6 py-4 text-center">
                    <p className="text-xs text-gray-400">
                        Powered by LINE Notification Service
                    </p>
                </div>
            </div>
        </div>
    );
}

// ============ Sub-Components ============

interface InfoRowProps {
    icon: React.ReactNode;
    label: string;
    value: string;
}

const InfoRow: React.FC<InfoRowProps> = ({ icon, label, value }) => (
    <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
        <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center text-green-600 flex-shrink-0 mt-0.5">
            {icon}
        </div>
        <div className="min-w-0">
            <p className="text-xs text-gray-500">{label}</p>
            <p className="text-sm text-gray-800 break-words">{value}</p>
        </div>
    </div>
);
