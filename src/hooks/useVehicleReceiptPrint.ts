import { useState, useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
export function useVehicleReceiptPrint() {
  const [scale, setScale] = useState(1.3);
  const printRef = useRef<HTMLDivElement>(null);
  const zoomIn = () => setScale((p) => Math.min(p + 0.1, 2));
  const zoomOut = () => setScale((p) => Math.max(p - 0.1, 0.5));
  const resetZoom = () => setScale(1);
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: 'ใบรับรถเข้าซ่อม',
    pageStyle: `
            @page {
                size: A4;
                margin: 3mm;
            }
            @media print {
                body {
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
            }
        `,
  });
  return {
    scale,
    printRef,
    zoomIn,
    zoomOut,
    resetZoom,
    handlePrint,
  };
}
