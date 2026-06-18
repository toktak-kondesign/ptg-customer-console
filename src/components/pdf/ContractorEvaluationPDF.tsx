'use client';

import * as React from 'react';
import { useState, useEffect, useRef } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import callApi, { API_BASE_URL } from '@/services/api';

interface EvaluationChoice {
    choice_id: number;
    question_id: number;
    choice_name: string;
    score: number;
    status: number;
    create_date: any;
    create_by: any;
    update_date: any;
    update_by: any;
}

interface EvaluationQuestion {
    question_id: number;
    question_name: string;
    status: number;
    create_date: any;
    create_by: any;
    update_date: any;
    update_by: any;
    question_choice: EvaluationChoice[];
}

interface EvaluationResponse {
    total: number;
    perPage: any;
    page: any;
    data: EvaluationQuestion[];
}

interface ContractorEvaluationPDFProps {
    serviceReqAssign_id?: string; // รับ ID เพื่อดึงข้อมูลการประเมิน
    ticket_no_assign?: string; // รับ ticket_no_assign เพื่อดึงข้อมูลผู้รับเหมา
    onGeneratingChange?: (isGenerating: boolean) => void; // Callback สำหรับแจ้งสถานะการสร้าง PDF
}

export default function ContractorEvaluationPDF({ serviceReqAssign_id, ticket_no_assign, onGeneratingChange }: ContractorEvaluationPDFProps) {
    const [evaluationData, setEvaluationData] = useState<EvaluationQuestion[]>([]);
    const [evaluationAnswers, setEvaluationAnswers] = useState<Record<number, { choice_id: number; score: number }>>({});
    const [totalScore, setTotalScore] = useState<number>(0);
    const [grade, setGrade] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
    const [isPdfMode, setIsPdfMode] = useState<boolean>(false); // เพิ่ม state สำหรับ PDF mode
    const [contractorData, setContractorData] = useState<any>(null); // เพิ่ม state สำหรับข้อมูลผู้รับเหมา
    const [logoDataUrl, setLogoDataUrl] = useState<string>('');

    const pdfContentRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const toResizedBase64 = (url: string, targetH = 28): Promise<string> =>
            fetch(url)
                .then((r) => r.blob())
                .then(
                    (blob) =>
                        new Promise<string>((resolve, reject) => {
                            const objUrl = URL.createObjectURL(blob);
                            const img = new Image();
                            img.onload = () => {
                                URL.revokeObjectURL(objUrl);
                                const w = img.naturalWidth > 0
                                    ? Math.round(img.naturalWidth * (targetH / img.naturalHeight))
                                    : targetH * 3;
                                const cv = document.createElement('canvas');
                                cv.width = w;
                                cv.height = targetH;
                                cv.getContext('2d')?.drawImage(img, 0, 0, w, targetH);
                                resolve(cv.toDataURL('image/png'));
                            };
                            img.onerror = reject;
                            img.src = objUrl;
                        })
                );
        toResizedBase64('/images/logo/logo.png')
            .then((dataUrl) => setLogoDataUrl(dataUrl))
            .catch(() => {});
    }, []);

    const Cell: React.FC<{
        w: string;
        center?: boolean;
        bold?: boolean;
        top?: boolean;
        h?: number;
        style?: React.CSSProperties;
        children?: React.ReactNode;
    }> = ({ w, center, bold, h, style, children }) => (
        <div
            style={{
                flex: `0 0 ${w}`,
                padding: 2,
                textAlign: center ? 'center' : 'left',
                fontWeight: bold ? 'bold' : undefined,
                display: 'flex',
                justifyContent: center ? 'center' : 'flex-start',
                alignItems: top ? 'flex-start' : center ? 'center' : 'flex-start',
                minHeight: h || 'auto',
                whiteSpace: 'pre-wrap',
                fontSize: 6,
                fontFamily: 'Sarabun, TH SarabunPSK, Arial, sans-serif',
                boxSizing: 'border-box',
                ...style,
            }}
        >
            {children}
        </div>
    );
    // ดึงข้อมูลการประเมินและข้อมูลผู้รับเหมาจาก API
    useEffect(() => {
        const fetchData = async () => {
            try {
                setIsLoading(true);

                // 1. ดึงรายการคำถามการประเมิน
                const questionsResponse = await callApi<EvaluationResponse>(
                    `${API_BASE_URL}/v1/evaluation/list`,
                    'GET'
                );

                if (questionsResponse?.data) {
                    setEvaluationData(questionsResponse.data);
                }

                // 2. ดึงข้อมูลผู้รับเหมา
                if (ticket_no_assign) {
                    const contractorResponse = await callApi<any>(
                        `${API_BASE_URL}/v1/repair-service-assign-records/list?ticket_no_assign=${ticket_no_assign}`,
                        'GET'
                    );

                    if (contractorResponse?.data && contractorResponse.data.length > 0) {
                        setContractorData(contractorResponse.data[0]);
                    }
                }

                // 3. ถ้ามี serviceReqAssign_id ให้ดึงคำตอบ
                if (serviceReqAssign_id) {
                    const answersResponse = await callApi<any>(
                        `${API_BASE_URL}/v1/evaluation/answer-form?serviceReqAssign_id=${serviceReqAssign_id}`,
                        'GET'
                    );

                    // รองรับหลายรูปแบบ response เหมือนในหน้า form
                    const rawRows: any[] = Array.isArray(answersResponse?.data)
                        ? answersResponse.data
                        : Array.isArray(answersResponse)
                            ? answersResponse
                            : Array.isArray(answersResponse?.rows)
                                ? answersResponse.rows
                                : [];

                    if (rawRows.length > 0) {
                        const answersMap: Record<number, { choice_id: number; score: number }> = {};
                        let total = 0;

                        rawRows.forEach((answer: any) => {
                            const questionId = Number(answer.question_id);
                            const choiceId = Number(answer.choice_id);
                            const score = Number(answer.score);

                            if (questionId) {
                                answersMap[questionId] = { choice_id: choiceId, score };
                                total += score;
                            }
                        });

                        setEvaluationAnswers(answersMap);
                        setTotalScore(total);

                        // คำนวณเกรด
                        let calculatedGrade = '';
                        if (total === 100) calculatedGrade = 'A';
                        else if (total === 75) calculatedGrade = 'B';
                        else if (total === 50) calculatedGrade = 'C';
                        else if (total < 50) calculatedGrade = 'D';
                        else {
                            if (total >= 90) calculatedGrade = 'A';
                            else if (total >= 75) calculatedGrade = 'B';
                            else if (total >= 50) calculatedGrade = 'C';
                            else calculatedGrade = 'D';
                        }

                        setGrade(calculatedGrade);
                    }
                }
            } catch (error) {
                console.error('Error fetching data:', error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [serviceReqAssign_id, ticket_no_assign]);

    const generatePDF = async () => {
        if (isLoading) { alert('กำลังโหลดข้อมูล กรุณารอสักครู่'); return; }
        const el = pdfContentRef.current;
        if (!el) return;

        try {
            setIsGeneratingPdf(true);
            onGeneratingChange?.(true);
            setIsPdfMode(true); // เปิด PDF mode
            await new Promise(r => setTimeout(r, 0));

            /* ---------- รอทุกฟอนต์โหลด ---------- */
            if ((document as any).fonts && (document as any).fonts.ready) {
                await (document as any).fonts.ready;   // <— สำคัญ
            }

            // 1) ตั้งค่าเอกสาร + พื้นที่วาง (A4 px ของ jsPDF)
            const pdf = new jsPDF({
                unit: 'px',
                format: 'a4',
                compress: false, // ปิดการบีบอัดเพื่อคุณภาพที่ดีกว่า
                precision: 16 // เพิ่มความแม่นยำ
            });
            const pageW = pdf.internal.pageSize.getWidth();
            const pageH = pdf.internal.pageSize.getHeight();

            // ขอบหน้า (ปรับได้ตามต้องการ)
            const MARGIN_X = 15;    // ลดจาก 26 เป็น 15 (ซ้าย-ขวา)
            const MARGIN_TOP = 15;  // บน
            const MARGIN_B = 20;    // ล่าง
            const boxW = pageW - MARGIN_X * 2;

            // 2) จำสไตล์เดิม แล้วบังคับ DOM ให้มีความกว้างเท่ากับพื้นที่พิมพ์จริง
            const prev = {
                width: el.style.width,
                padding: el.style.padding,
                boxSizing: el.style.boxSizing,
                position: el.style.position,
                left: el.style.left,
                top: el.style.top,
            };
            el.style.boxSizing = 'border-box';
            el.style.width = `${boxW}px`;
            el.style.padding = `${MARGIN_TOP}px ${MARGIN_X}px ${MARGIN_B}px`;
            el.style.position = 'absolute';
            el.style.left = '-9999px';
            el.style.top = '-9999px';

            // รอให้ DOM update เสร็จสมบูรณ์
            await new Promise(resolve => {
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        // รอเพิ่มเติมเพื่อให้แน่ใจว่า rendering เสร็จสมบูรณ์
                        setTimeout(resolve, 100);
                    });
                });
            });

            // ตรวจสอบว่า element ยังคงอยู่ใน DOM
            if (!document.contains(el)) {
                throw new Error('Element not found in DOM');
            }

            // 3) จับภาพด้วย scale พอดี (เร็ว + คม พอประมาณ)
            const canvas = await html2canvas(el, {
                backgroundColor: '#ffffff',
                scale: 3, // scale เป็น 3 เพื่อความคมชัดสูงสุด
                useCORS: true,
                allowTaint: true,
                windowWidth: boxW,         // ให้ layout คำนวณที่กว้างเท่ากับกล่องจริง
                imageTimeout: 0,
                removeContainer: true,
                logging: false, // ปิด logging เพื่อประสิทธิภาพ
                foreignObjectRendering: false, // ปิด foreignObjectRendering เพื่อความเสถียร
                ignoreElements: (element: Element) => {
                    // ละเว้น elements ที่ไม่จำเป็น
                    return element.classList.contains('no-print') ||
                        (element as HTMLElement).style.display === 'none';
                }
            });

            // 4) ใส่ภาพลง PDF แบบ 1:1 ภายในกรอบ (ไม่ย่อ/ขยายซ้ำ)
            const imgW = boxW;
            const imgH = canvas.height * (imgW / canvas.width);

            // ใช้ PNG เพื่อคุณภาพที่ดีกว่า (เหมือน PrintModal)
            const dataUrl = canvas.toDataURL('image/png', 1.0); // ใช้คุณภาพสูงสุด

            // เพิ่มการจัดการภาพให้คมชัดยิ่งขึ้น
            const img = new Image();
            img.onload = () => {
                // สร้าง canvas ใหม่เพื่อปรับคุณภาพภาพ
                const qualityCanvas = document.createElement('canvas');
                const ctx = qualityCanvas.getContext('2d');
                if (ctx) {
                    qualityCanvas.width = img.width;
                    qualityCanvas.height = img.height;

                    // ใช้ imageSmoothingEnabled: false เพื่อความคมชัด
                    ctx.imageSmoothingEnabled = false;
                    ctx.drawImage(img, 0, 0);
                    el.style.padding = '0';

                    // แปลงเป็น dataURL ใหม่
                    const highQualityDataUrl = qualityCanvas.toDataURL('image/png', 1.0);
                    pdf.addImage(highQualityDataUrl, 'PNG', MARGIN_X, MARGIN_TOP, imgW, imgH);

                    // เปิดไฟล์
                    const blob = pdf.output('blob');
                    const url = URL.createObjectURL(blob);
                    window.open(url, '_blank');
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                }
            };
            img.src = dataUrl;

            // คืนสไตล์เดิม
            el.style.width = prev.width;
            el.style.padding = prev.padding;
            el.style.boxSizing = prev.boxSizing;
            el.style.position = prev.position;
            el.style.left = prev.left;
            el.style.top = prev.top;

        } catch (e) {
            console.error(e);
            alert('เกิดข้อผิดพลาดในการสร้าง PDF');
        } finally {
            setIsGeneratingPdf(false);
            onGeneratingChange?.(false);
            setIsPdfMode(false); // ปิด PDF mode
        }
    };

    if (isLoading) {
        return (
            <button
                disabled
                className="inline-flex items-center justify-center rounded-md bg-gray-400 px-6 py-3 text-base font-medium text-white cursor-not-allowed"
            >
                <svg className="w-5 h-5 mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                กำลังโหลดข้อมูล...
            </button>
        );
    }

    return (
        <>
            {/* ปุ่มสร้าง PDF */}
            <button
                onClick={generatePDF}
                disabled={isGeneratingPdf}
                className="inline-flex items-center justify-center rounded-md bg-blue-600 px-6 py-3 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
                {isGeneratingPdf ? (
                    <>
                        <svg className="w-5 h-5 mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        กำลังสร้าง PDF...
                    </>
                ) : (
                    <>
                        Print
                    </>
                )}
            </button>

            {/* เนื้อหา PDF (ซ่อนไว้เสมอ) */}
            <div
                ref={pdfContentRef}
                style={{
                    position: 'absolute',
                    left: '-9999px',
                    top: '-9999px',
                    background: '#ffffff',
                    color: '#000000',
                    padding: '20px',
                    fontFamily: 'Sarabun, TH SarabunPSK, Arial, sans-serif',
                    fontSize: 8,
                    lineHeight: '1.6',
                    border: 'none',
                    boxShadow: 'none',
                }}
            >
                <div style={{
                    position: 'relative', minHeight: 14, marginBottom: 8,
                    border: 'none',
                    boxShadow: 'none',
                }}>
                    <img
                        src={logoDataUrl || '/images/logo/logo.png'}
                        alt="logo"
                        style={{
                            height: 14, width: 'auto', position: 'absolute', left: 0, top: 0,
                            border: 'none',
                            boxShadow: 'none',
                        }}
                    />
                </div>

                {/* Header */}
                <div style={{ textAlign: 'center', marginBottom: '12px' }}>
                    <div style={{ fontSize: 8, fontWeight: 'bold', marginBottom: '8px' }}>
                        ใบประเมินผู้รับเหมาเมื่อส่งมอบงาน
                    </div>
                    <div style={{ fontSize: 7, marginBottom: '0', marginTop: -10, paddingLeft: "300px" }}>
                        {contractorData?.finish_date ? contractorData.finish_date.split(' ')[0] : '\u00a0'}
                    </div>
                    <div style={{ fontSize: 7, textAlign: 'right', marginBottom: '4px', marginTop: -10, paddingLeft: 100 }}>
                        วันที่ประเมิน__________________________________
                    </div>
                    <div style={{ fontSize: 7, textAlign: 'right', marginBottom: '4px' }}>
                        รหัสโครงการ__________________________________งวดงานที่ ______________ /_____________
                    </div>
                </div>

                <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                    <div style={{ fontSize: 7, textAlign: 'left', marginBottom: '4px', display: 'flex', alignItems: 'center' }}>
                        <span>ชื่อผู้รับเหมา</span>
                        <div
                            style={{
                                borderBottom: '0.5px solid #000',
                                width: '160px',
                                margin: '0 4px',
                                lineHeight: '18px', // บังคับความสูงบรรทัดให้เส้นอยู่ต่ำ
                            }}
                        >
                            {contractorData?.supplier_list[0]?.supplier_name || '\u00a0'}
                        </div>
                        <span>ชื่อผู้ติดต่อ</span>
                        <div
                            style={{
                                borderBottom: '0.5px solid #000',
                                flex: 1,
                                marginLeft: '4px',
                                lineHeight: '18px',
                            }}
                        >
                            &nbsp;
                        </div>
                    </div>
                    {/* <div style={{ fontSize: 7, textAlign: 'left', marginBottom: '4px' }}>
                        ชื่อผู้รับเหมา____________________________________________________________
                        ชื่อผู้ติดต่อ___________________________________________________________________________________
                    </div> */}
                    <div style={{ fontSize: 7, textAlign: 'left', marginBottom: '4px' }}>
                        ชื่อโครงการที่รับจ้าง_________________________________________________________________________________________________________________________________________________
                    </div>
                    <div style={{ fontSize: 7, textAlign: 'left', marginBottom: '4px' }}>
                        สถานที่________________________________________________________________________________________________________วันที่ส่งงาน__________________________________________
                    </div>
                </div>

                <div style={{ width: '100%', marginBottom: 2, marginTop: 8, display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', backgroundColor: '#f0f0f0' }}>
                        <Cell w="25%" center bold style={{ borderTop: '1px solid #333', borderLeft: '1px solid #333', paddingBottom: 6 }}>หัวข้อประเมิน</Cell>
                        <Cell w="50%" center bold style={{ borderTop: '1px solid #333', borderLeft: '1px solid #333', paddingBottom: 6 }}>หลักเกณฑ์การให้คะแนน</Cell>
                        <Cell w="14%" center bold style={{ borderTop: '1px solid #333', borderLeft: '1px solid #333', paddingBottom: 6 }}>คะแนน</Cell>
                        <Cell w="11%" center bold style={{ borderTop: '1px solid #333', borderLeft: '1px solid #333', borderRight: '1px solid #333', paddingBottom: 6 }}>คะแนนที่ได้</Cell>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                        {evaluationData.map((question, questionIndex) => {
                            const choices = question.question_choice || [];
                            const questionScore = evaluationAnswers[question.question_id]?.score || 0;
                            const LINE_H = 10;
                            const VPAD_TOP = 0;
                            const VPAD_BOTTOM = 6;
                            const BASE_MIN = 14;
                            const rowHeight = Math.max(LINE_H * Math.max(choices.length, 1) + VPAD_TOP + VPAD_BOTTOM, BASE_MIN);

                            return (
                                <div key={question.question_id} style={{ display: 'flex' }}>
                                    {/* คอลัมน์ 0: หัวข้อประเมิน (หนึ่งเซลล์สูงเท่ากลุ่ม) */}
                                    <Cell
                                        w="25%"
                                        bold
                                        h={rowHeight}
                                        style={{
                                            borderTop: '1px solid #333',
                                            borderLeft: '1px solid #333',
                                            borderBottom: 'none',
                                            borderRight: 'none',
                                            alignItems: 'flex-start',
                                            paddingTop: VPAD_TOP,
                                            paddingBottom: VPAD_BOTTOM,
                                        }}
                                    >
                                        {questionIndex + 1}. {question.question_name}
                                    </Cell>

                                    <div
                                        style={{
                                            flex: '0 0 64%',
                                            display: 'grid',
                                            gridTemplateColumns: '3.54fr 1fr',
                                            borderTop: '1px solid #333',
                                            borderLeft: '1px solid #333',
                                            borderBottom: 'none',
                                            borderRight: 'none'
                                        }}
                                    >
                                        {choices.map((c, idx) => {
                                            const isLast = idx === choices.length - 1;
                                            const bottomPadding = isLast ? VPAD_BOTTOM : 2; // 2px สำหรับระหว่างข้อ

                                            return (
                                                <React.Fragment key={c.choice_id}>
                                                    {/* ซ้าย: ข้อความหลักเกณฑ์ */}
                                                    <div
                                                        style={{
                                                            paddingTop: VPAD_TOP,
                                                            paddingBottom: bottomPadding,
                                                            paddingLeft: 2,
                                                            paddingRight: 2,
                                                            fontSize: 6,
                                                            lineHeight: `${LINE_H}px`,
                                                            whiteSpace: 'pre-wrap'
                                                        }}
                                                    >
                                                        {idx + 1}) {c.choice_name}
                                                    </div>

                                                    {/* ขวา: คะแนน */}
                                                    <div
                                                        style={{
                                                            paddingTop: VPAD_TOP,
                                                            paddingBottom: bottomPadding,
                                                            paddingLeft: 2,
                                                            paddingRight: 2,
                                                            fontSize: 6,
                                                            lineHeight: `${LINE_H}px`,
                                                            borderLeft: '1px solid #333',
                                                            textAlign: 'center'
                                                        }}
                                                    >
                                                        {c.score} คะแนน
                                                    </div>
                                                </React.Fragment>
                                            );
                                        })}
                                    </div>

                                    <Cell
                                        w="11%"
                                        bold
                                        h={rowHeight}
                                        center
                                        style={{
                                            borderTop: '1px solid #333',
                                            borderLeft: '1px solid #333',
                                            borderBottom: 'none',
                                            borderRight: '1px solid #333',
                                            alignItems: 'center',
                                            textAlign: 'center',
                                            paddingTop: VPAD_TOP,
                                            paddingBottom: VPAD_BOTTOM,
                                        }}
                                    >
                                        {questionScore}
                                    </Cell>
                                </div>
                            );
                        })}

                        {/* รวมคะแนน */}
                        <div style={{ display: 'flex' }}>
                            <Cell w="25%" center style={{ borderTop: '1px solid #333', borderLeft: '1px solid #333', borderBottom: '1px solid #333' }} />
                            <Cell w="50%" center bold style={{ borderTop: '1px solid #333', borderLeft: '1px solid #333', borderBottom: '1px solid #333', paddingBottom: 8, }}>รวมคะแนน</Cell>
                            <Cell w="14%" center style={{ borderTop: '1px solid #333', borderLeft: '1px solid #333', borderBottom: '1px solid #333', paddingBottom: 8 }}>เกรด {grade || '...............'}</Cell>
                            <Cell w="11%" center style={{ border: '1px solid #333', paddingBottom: 8 }}>คะแนน {totalScore || ' ..........'}</Cell>
                        </div>
                    </div>
                </div>

                {/* การแปลผลการประเมิน */}
                <div style={{ marginBottom: '0px', fontSize: 7 }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '2px', fontSize: 7 }}>
                        การแปลผลการประเมิน
                    </div>
                    <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 6 }}>
                        <tbody>
                            <tr>
                                <td style={{ padding: '2px 4px 2px 0', width: '10%', verticalAlign: 'top', whiteSpace: 'nowrap' }}>
                                    &#9679; กลุ่ม A
                                </td>
                                <td style={{ padding: '2px 4px', width: '35%' }}>
                                    หมายถึง &nbsp; เป็นผู้รับเหมาอยู่ในกลุ่มดีมาก
                                </td>
                                <td style={{ padding: '2px 4px', textAlign: 'left', width: '40%' }}>
                                    มีคะแนนที่ได้เท่ากับ 100
                                </td>
                            </tr>
                            <tr>
                                <td style={{ padding: '2px 4px 2px 0', whiteSpace: 'nowrap' }}>&#9679; กลุ่ม B</td>
                                <td style={{ padding: '2px 4px' }}>หมายถึง &nbsp; เป็นผู้รับเหมาอยู่ในกลุ่มดี</td>
                                <td style={{ padding: '2px 4px', textAlign: 'left' }}>มีคะแนนที่ได้เท่ากับ 75</td>
                            </tr>
                            <tr>
                                <td style={{ padding: '2px 4px 2px 0', whiteSpace: 'nowrap' }}>&#9679; กลุ่ม C</td>
                                <td style={{ padding: '2px 4px' }}>หมายถึง &nbsp; เป็นผู้รับเหมาอยู่ในกลุ่มพอใช้</td>
                                <td style={{ padding: '2px 4px', textAlign: 'left' }}>มีคะแนนที่ได้เท่ากับ 50</td>
                            </tr>
                            <tr>
                                <td style={{ padding: '2px 4px 2px 0', whiteSpace: 'nowrap' }}>&#9679; กลุ่ม D</td>
                                <td style={{ padding: '2px 4px' }}>หมายถึง &nbsp; เป็นผู้รับเหมาอยู่ในกลุ่มต้องปรับปรุง</td>
                                <td style={{ padding: '2px 4px', textAlign: 'left' }}>มีคะแนนที่ได้ต่ำกว่า 50</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                {/* บล็อกลงชื่อแบบ 2x2 */}
                <div style={{ marginTop: 6, marginBottom: 14, fontSize: 7, lineHeight: 1.5 }}>
                    {/* แถวบน */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
                        {/* ซ้ายบน: วิศวกร */}
                        <div style={{ width: '48%', display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div style={{ textAlign: 'left', paddingLeft: 16 }}>
                                ลงชื่อ.................................................................วิศวกร
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                (.......................................................................)
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                วันที่........../................../................
                            </div>
                        </div>

                        {/* ขวาบน: จป.วิชาชีพ */}
                        <div style={{ width: '48%', display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div style={{ textAlign: 'right' }}>
                                ลงชื่อ.................................................................จป.วิชาชีพ
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                (.......................................................................)
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                วันที่........../................../................
                            </div>
                        </div>
                    </div>

                    {/* แถวล่าง */}
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        {/* ซ้ายล่าง: ผู้แจ้งซ่อม */}
                        {/* <div style={{ width: '48%', display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div style={{ textAlign: 'left' }}>
                                ลงชื่อ.................................................................ผู้แจ้งซ่อม
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                (.......................................................................)
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                วันที่........../................../................
                            </div>
                        </div> */}
                        {/* ซ้ายล่าง: ผู้แจ้งซ่อม */}
                        <div style={{ width: '48%', display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div style={{ textAlign: 'left', paddingLeft: 16 }}>
                                ลงชื่อ.................................................................ผู้แจ้งซ่อม
                            </div>
                            <div style={{ textAlign: 'center', marginTop: -3 }}>
                                {contractorData?.create_by_name || '\u00a0'}
                            </div>
                            <div style={{ textAlign: 'center', marginTop: -11 }}>
                                (.......................................................................)
                            </div>
                            <div style={{ textAlign: 'center', marginTop: -2, paddingLeft: 26 }}>
                                {contractorData?.finish_date ? (
                                    (() => {
                                        const [day, month, year] = contractorData.finish_date.split(' ')[0].split('/');
                                        return (
                                            <>
                                                <span style={{ display: 'inline-block', width: 10 }}>{day}</span>
                                                <span style={{ display: 'inline-block', width: 40 }}>{month}</span>
                                                <span style={{ display: 'inline-block', width: 40 }}>{year}</span>
                                            </>
                                        );
                                    })()
                                ) : (
                                    '\u00A0'
                                )}
                            </div>
                            <div style={{ textAlign: 'center', marginTop: -13 }}>
                                วันที่........../................../................
                            </div>
                        </div>

                        {/* ขวาล่าง: ผู้จัดการฝ่ายอำนวยการ */}
                        <div style={{ width: '48%', display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div style={{ textAlign: 'right' }}>
                                ลงชื่อ...............................................ผู้จัดการฝ่ายอำนวยการ
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                (.......................................................................)
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                วันที่........../................../................
                            </div>
                        </div>
                    </div>
                </div>


                {/* Footer */}
                <div style={{
                    position: 'absolute',
                    bottom: '18px',
                    left: '18px',
                    fontSize: 6,
                    color: '#000'
                }}>
                    FM-AD-11,Rev.00,14/12/2562
                </div>
            </div >
        </>
    );
}
