'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useReactToPrint } from 'react-to-print';
import { useVehicleReceiptPrint } from '@/hooks/useVehicleReceiptPrint';
import { useVehicleReceiptPrintData } from '@/hooks/useVehicleReceiptPrintData';
import Preview from '@/components/vehicle-receipt/print/Preview';
import { useParams, useRouter } from 'next/navigation';

//Component
import { ZoomControls } from '@/components/vehicle-receipt/print/ZoomControls';

export default function VehicleReceiptPage() {
    const {
        scale,
        printRef,
        zoomIn,
        zoomOut,
        resetZoom,
        handlePrint,
    } = useVehicleReceiptPrint();
    const params = useParams();
    const receiptId = params?.id as string;
    const { data, loading } = useVehicleReceiptPrintData(receiptId);
    useEffect(() => {
        if (data) {
            console.log('Fetched print data:', data);
        }
    }, [data]);
    return (
        <div className="min-h-screen bg-gray-100 py-8">
            {/* Zoom Controls */}
            <ZoomControls scale={scale} zoomIn={zoomIn} zoomOut={zoomOut} resetZoom={resetZoom} onPrint={handlePrint} />


            {/* A4 Form Container */}
            <div className="flex justify-center items-start overflow-auto p-4">
                <div
                    style={{
                        transform: `scale(${scale})`,
                        transformOrigin: 'top center',
                        transition: 'transform 0.3s ease',
                    }}
                    className="bg-white shadow-2xl"
                >
                    {/* A4 Paper Size: 210mm x 297mm = 794px x 1123px at 96 DPI */}
                    <Preview ref={printRef} data={data} />
                </div>
            </div>
        </div>
    );
}
