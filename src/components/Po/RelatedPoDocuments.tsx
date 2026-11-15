"use client";

import { EyeOutlined, FileTextOutlined, PaperClipOutlined, ReloadOutlined } from "@ant-design/icons";
import { Button, Empty, Spin, message } from "antd";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PoDocumentFile, PoDocumentTypeGroup } from "@/types/po-documents";
import { getPurchaseOrderDocumentsService } from "@/services/poService";

interface RelatedDocumentFile extends PoDocumentFile {
  documentId: number;
  documentName: string | null;
  documentTypeLabel: string;
}

interface RelatedPoDocumentsProps {
  poNumber: string | null;
  enabled: boolean;
}

function formatFileSize(sizeBytes: number): string | null {
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) return null;
  if (sizeBytes < 1024) return `${sizeBytes} B`;
  if (sizeBytes < 1024 * 1024) return `${(sizeBytes / 1024).toFixed(1)} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileType(file: PoDocumentFile): string {
  const mimeSubtype = file.mime_type?.split("/")[1]?.trim();
  if (mimeSubtype) return mimeSubtype.toUpperCase();

  const extension = file.file_name.split(".").pop()?.trim();
  return extension ? extension.toUpperCase() : "FILE";
}

function createDocumentBlob(contentBase64: string, mimeType: string | null): Blob {
  const commaIndex = contentBase64.indexOf(",");
  const base64 = commaIndex >= 0 ? contentBase64.slice(commaIndex + 1) : contentBase64;
  const binary = window.atob(base64);
  const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
  return new Blob([bytes], { type: mimeType || "application/octet-stream" });
}

export function RelatedPoDocuments({ poNumber, enabled }: RelatedPoDocumentsProps) {
  const [documentTypes, setDocumentTypes] = useState<PoDocumentTypeGroup[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestVersion = useRef(0);

  const relatedFiles = useMemo<RelatedDocumentFile[]>(() => (
    documentTypes.flatMap(documentType => (
      documentType.documents.flatMap(document => (
        document.files.map(file => ({
          ...file,
          documentId: document.id,
          documentName: document.document_name,
          documentTypeLabel: documentType.document_type_label,
        }))
      ))
    ))
  ), [documentTypes]);

  const loadDocuments = useCallback(async (signal?: AbortSignal) => {
    if (!poNumber) return;

    const currentRequest = ++requestVersion.current;
    setDocumentTypes([]);
    setIsLoading(true);
    setError(null);

    try {
      const response = await getPurchaseOrderDocumentsService({ poNumber }, { signal });
      if (signal?.aborted || currentRequest !== requestVersion.current) return;

      if (response.success && response.data) {
        setDocumentTypes(response.data.document_types ?? []);
        return;
      }

      setDocumentTypes([]);
      if (response.code !== "DOCUMENTS_NOT_FOUND") {
        setError(response.message || "ไม่สามารถดึงเอกสารที่เกี่ยวข้องได้");
      }
    } catch (loadError) {
      if (
        signal?.aborted
        || currentRequest !== requestVersion.current
        || (loadError instanceof Error && loadError.name === "AbortError")
      ) return;

      setDocumentTypes([]);
      setError("ไม่สามารถดึงเอกสารที่เกี่ยวข้องได้");
    } finally {
      if (!signal?.aborted && currentRequest === requestVersion.current) {
        setIsLoading(false);
      }
    }
  }, [poNumber]);

  useEffect(() => {
    if (!enabled || !poNumber) {
      requestVersion.current += 1;
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void loadDocuments(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, loadDocuments, poNumber]);

  const openDocument = useCallback((file: RelatedDocumentFile) => {
    if (!file.content_base64) return;

    try {
      const url = window.URL.createObjectURL(createDocumentBlob(file.content_base64, file.mime_type));
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 60_000);
    } catch {
      message.error("ไฟล์เอกสารอยู่ในรูปแบบที่ไม่ถูกต้อง");
    }
  }, []);

  if (!poNumber) return null;

  return (
    <section className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-5" aria-labelledby="related-po-documents-title">
      <div className="flex items-center gap-3 border-b border-slate-200 pb-3">
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
          <PaperClipOutlined className="text-lg" />
        </div>
        <div className="min-w-0">
          <h3 id="related-po-documents-title" className="m-0 text-base font-black text-slate-800">เอกสารที่เกี่ยวข้อง</h3>
          {!isLoading && relatedFiles.length > 0 ? (
            <p className="m-0 mt-0.5 text-xs text-slate-500">{relatedFiles.length.toLocaleString("th-TH")} ไฟล์</p>
          ) : null}
        </div>
        <Button
          type="text"
          size="small"
          icon={<ReloadOutlined />}
          loading={isLoading}
          onClick={() => void loadDocuments()}
          aria-label="รีเฟรชเอกสารที่เกี่ยวข้อง"
          title="รีเฟรชเอกสารที่เกี่ยวข้อง"
          className="ml-auto !text-slate-600"
        />
      </div>

      {isLoading ? (
        <div className="flex min-h-20 items-center gap-3 text-sm text-slate-500">
          <Spin size="small" />
          <span>กำลังค้นหาเอกสารที่เกี่ยวข้อง</span>
        </div>
      ) : error ? (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span>{error}</span>
          <Button size="small" onClick={() => void loadDocuments()}>ลองอีกครั้ง</Button>
        </div>
      ) : relatedFiles.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={<span className="text-sm text-slate-500">ไม่พบเอกสารที่เกี่ยวข้องกับ PO นี้</span>}
          className="mb-0 mt-4"
        />
      ) : (
        <div className="mt-4 space-y-5">
          {documentTypes.map(documentType => {
            const files = documentType.documents.flatMap(document => (
              document.files.map(file => ({
                ...file,
                documentId: document.id,
                documentName: document.document_name,
                documentTypeLabel: documentType.document_type_label,
              }))
            ));

            if (files.length === 0) return null;

            return (
              <div key={documentType.document_type_id ?? documentType.document_type_label}>
                <h4 className="mb-2 text-sm font-bold text-slate-700">{documentType.document_type_label}</h4>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {files.map(file => {
                    const hasContent = Boolean(file.content_base64);
                    const fileName = file.original_name || file.file_name || file.documentName || "เอกสาร";
                    const metadata = [getFileType(file), formatFileSize(file.size_bytes)].filter(Boolean).join(" · ");

                    return (
                      <Button
                        key={`${file.documentId}-${file.id}`}
                        disabled={!hasContent}
                        onClick={() => openDocument(file)}
                        title={hasContent ? `เปิดเอกสาร ${fileName}` : "ไม่สามารถอ่านไฟล์นี้ได้"}
                        aria-label={hasContent ? `เปิดเอกสาร ${fileName}` : `ไม่สามารถอ่านไฟล์ ${fileName}`}
                        className="!h-auto !min-h-16 !whitespace-normal !rounded-md !border-slate-200 !bg-white !px-3 !py-2 !text-left hover:!border-blue-200 hover:!bg-blue-50 disabled:!bg-slate-100"
                      >
                        <span className="flex w-full min-w-0 items-center gap-3">
                          <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md ${hasContent ? "bg-blue-50 text-blue-600" : "bg-slate-200 text-slate-400"}`}>
                            <FileTextOutlined className="text-base" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block line-clamp-2 text-sm font-bold leading-5 text-slate-700">{fileName}</span>
                            <span className="mt-0.5 block text-xs font-normal text-slate-500">{metadata}</span>
                          </span>
                          <EyeOutlined className={`flex-shrink-0 ${hasContent ? "text-slate-500" : "text-slate-400"}`} />
                        </span>
                      </Button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
