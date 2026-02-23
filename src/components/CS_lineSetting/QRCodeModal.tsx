'use client';

import React, { useEffect, useRef } from 'react';
import { Modal } from '@/components/ui/modal';
import { FiDownload, FiCopy, FiCheck } from 'react-icons/fi';

interface QRCodeModalProps {
    isOpen: boolean;
    onClose: () => void;
    url: string;
    companyName: string;
    copied: boolean;
    onCopy: () => void;
}

const QRCodeModal: React.FC<QRCodeModalProps> = ({
    isOpen,
    onClose,
    url,
    companyName,
    copied,
    onCopy,
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (isOpen && url && canvasRef.current) {
            generateQR(url, canvasRef.current);
        }
    }, [isOpen, url]);

    const handleDownload = () => {
        if (!canvasRef.current) return;
        const link = document.createElement('a');
        link.download = `LINE_LIFF_QR_${companyName.replace(/\s+/g, '_')}.png`;
        link.href = canvasRef.current.toDataURL('image/png');
        link.click();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} className="max-w-[420px] p-6 sm:p-8">
            <div className="text-center">
                <div className="mb-4">
                    <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center mx-auto mb-3">
                        <svg viewBox="0 0 24 24" className="w-7 h-7 text-green-600" fill="currentColor">
                            <path d="M12 2C6.48 2 2 5.82 2 10.5c0 2.82 1.63 5.33 4.18 6.97l-.54 3.2a.5.5 0 00.73.54l3.73-2.06c.6.1 1.24.15 1.9.15 5.52 0 10-3.82 10-8.5S17.52 2 12 2z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                        LINE LIFF QR Code
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{companyName}</p>
                </div>

                {/* QR Canvas */}
                <div className="bg-white p-4 rounded-xl inline-block mb-4 shadow-inner">
                    <canvas ref={canvasRef} width={256} height={256} className="mx-auto" />
                </div>

                {/* URL display */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 mb-4">
                    <p className="text-xs font-mono text-gray-600 dark:text-gray-300 break-all">{url}</p>
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                    <button
                        onClick={onCopy}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 ring-1 ring-inset ring-gray-300 dark:ring-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                    >
                        {copied ? <FiCheck className="w-4 h-4" /> : <FiCopy className="w-4 h-4" />}
                        {copied ? 'Copied!' : 'Copy URL'}
                    </button>
                    <button
                        onClick={handleDownload}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-brand-500 text-white hover:bg-brand-600 transition-colors"
                    >
                        <FiDownload className="w-4 h-4" />
                        Download QR
                    </button>
                </div>
            </div>
        </Modal>
    );
};

/**
 * Simple QR code generator using canvas
 * For production, consider using a library like `qrcode` or `qrcode.react`
 */
function generateQR(text: string, canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 256;
    canvas.width = size;
    canvas.height = size;

    // White background  
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);

    // Use QR API to generate the image
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
        ctx.drawImage(img, 0, 0, size, size);
    };
    // Using a public QR code API
    img.src = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(text)}&format=png&margin=10`;
}

export default QRCodeModal;
