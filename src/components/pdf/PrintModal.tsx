'use client';
import * as React from 'react';
import { Modal } from '@/components/ui/modal';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  data?: any[];
}

export default function PrintModal({ isOpen, onClose, data = [] }: PrintModalProps) {
  const printRef = React.useRef<HTMLDivElement>(null);

  const handleDownloadPdf = async () => {
    console.log('download pdf');
    const element = printRef.current;
    if (element) {
      const canvas = await html2canvas(element);
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: 'a4'
      });
      const imgProperties = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProperties.height * pdfWidth) / imgProperties.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save('report.pdf');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="max-w-[1024px] p-5 lg:p-8"
    >
      <div ref={printRef} style={{ paddingBlock: '60px', paddingInline: '40px'}}>
        <h1>รายการรอมอบหมายงานช่าง</h1>
        <table className="w-full">
          <thead>
            <tr>
              <th>ลำดับ</th>
              <th>ผู้ขอรับบริการ</th>
              <th>ตำแหน่ง</th>
              <th>แผนก</th>
              <th>โทร</th>
            </tr>
          </thead>
          <tbody>
            {data.length > 0 ? (
              data.map((item, index) => (
                <tr key={index}>
                  <td>{index + 1}</td>
                  <td>{item.name || 'นายผาสุข เลิศบัวบาน'}</td>
                  <td>{item.position || 'ตำแหน่ง xxx'}</td>
                  <td>{item.department || 'แผนก xxxx'}</td>
                  <td>{item.phone || 'โทร. 0000'}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td>1</td>
                <td>นายผาสุข เลิศบัวบาน</td>
                <td>ตำแหน่ง xxx</td>
                <td>แผนก xxxx</td>
                <td>โทร. 0000</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div style={{ margin: '35px'}}>
        <button 
          className='bg-blue-500 text-white px-4 py-2 rounded-md'
          onClick={handleDownloadPdf}
        >
          Print
        </button>
      </div>
    </Modal>
  );
} 