export interface GetPurchaseOrderDocumentsRequest {
  poNumber: string;
}

export interface PoDocumentFile {
  id: number;
  document_id: number;
  file_name: string;
  original_name: string;
  is_main: boolean;
  status: string;
  mime_type: string | null;
  size_bytes: number;
  content_base64: string | null;
  content_error?: "missing_on_disk" | "no_storage_path" | "read_failed";
}

export interface PoDocument {
  id: number;
  tracking_number: string | null;
  document_name: string | null;
  document_type_id: string | null;
  document_subtype_id: string | null;
  status: string | null;
  storage_code: string | null;
  folder_id: string | null;
  folder_name: string | null;
  keywords: string | null;
  note: string | null;
  created_by: string | null;
  registered_by_display: string | null;
  registered_department_display: string | null;
  receive_channel_display: string | null;
  current_holder: Record<string, unknown> | null;
  current_holder_display: string | null;
  document_ref: string | null;
  created_at: string;
  updated_at: string;
  file_count: number;
  fields: Record<string, unknown>;
  files: PoDocumentFile[];
}

export interface PoDocumentTypeGroup {
  document_type_id: string | null;
  document_type_label: string;
  document_count: number;
  documents: PoDocument[];
}

export interface GetPurchaseOrderDocumentsResponse {
  success: boolean;
  code?: string;
  message: string;
  data?: {
    purchase_order: { number: string };
    filter: {
      document_types_requested: string[];
      document_types_matched: Array<{
        document_type_id: string;
        code: string | null;
        label: string;
      }>;
    } | null;
    summary: {
      document_count: number;
      file_count: number;
      type_count: number;
    };
    document_types: PoDocumentTypeGroup[];
  };
}
