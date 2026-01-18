import { RecordingProps, InspectionProps } from '@/types/pm';
import { processImageToFile } from './helper';

interface PrepareSaveFormDataParams {
    summaryText: string;
    passCount: number;
    failCount: number;
    totalCount: number;
    qtyNa: number;
    additionalPdfFile: File | null;
    inspectionItems: InspectionProps[];
    recordingData: RecordingProps | undefined;
    checksheetId: string;
}

export const prepareSaveFormData = async ({
    summaryText,
    passCount,
    failCount,
    totalCount,
    qtyNa,
    additionalPdfFile,
    inspectionItems,
    recordingData,
    checksheetId,
}: PrepareSaveFormDataParams): Promise<FormData> => {
    // Create FormData
    const formData = new FormData();
    console.log("recordingData ----> ", recordingData);
    console.log("inspectionItems ----> ", inspectionItems);
    // Add basic fields
    formData.append('remark', summaryText || '');
    formData.append('qty_normal', passCount.toString());
    formData.append('qty_na', qtyNa.toString());
    formData.append('qty_all', totalCount.toString());
    formData.append('qty_abnormal', failCount.toString());
    formData.append('checksheet_id', checksheetId);
    if (additionalPdfFile) {
        formData.append('pdf_file', additionalPdfFile);
    }

    // Map inspectionItems with checksheetList_info
    if (
        recordingData?.checksheet_list &&
        Array.isArray(recordingData.checksheet_list)
    ) {
        for (let i = 0; i < inspectionItems.length; i++) {
            const item = inspectionItems[i];
            const checksheetListInfo = recordingData.checksheet_list[i];

            if (!checksheetListInfo?.checksheetList_id) {
                console.warn(`[บันทึก] Missing checksheetList_id for item ${i + 1}`);
                continue;
            }

            // Get checksheetList_id
            const checksheetListId = checksheetListInfo.checksheetList_id;

            // Map status to data_results
            // 0 = ยังไม่ได้เลือก, 1 = ปกติ (pass), 2 = ไม่ปกติ (fail)
            let dataResults = '0'; // default: ยังไม่ได้เลือก
            if (item.status === 'pass') {
                dataResults = '1'; // ปกติ
            } else if (item.status === 'fail') {
                dataResults = '2'; // ไม่ปกติ
            }

            // Get data_values (สำหรับ textNote type - การระบุค่า)
            // ส่งเฉพาะเมื่อเป็น textNote type หรือมีค่าที่ระบุ
            const dataValues =
                (item.optionType === 'textNote' || item.optionType === 2) && item.value
                    ? item.value
                    : '0';

            // Get comment (ถ้ามี)
            const comment = item.comment || '';

            // Add checksheetList fields
            formData.append(`checksheetList_id[${i}][checksheetList_id]`, checksheetListId);
            formData.append(`checksheetList_id[${i}][data_results]`, dataResults);
            formData.append(`checksheetList_id[${i}][data_values]`, dataValues);
            if (comment) {
                formData.append(`checksheetList_id[${i}][comments]`, comment);
            }

            // Handle images
            if (item.images && item.images.length > 0) {
                // Use the first image
                const imageUrl = item.images[0];
                const file = await processImageToFile(imageUrl, i);

                if (file) {
                    formData.append(`checksheetList_id[${i}][img]`, file);
                } else if (!imageUrl.startsWith('http')) {
                    // If conversion failed and it wasn't a remote URL (which we already attempted), log warning
                    console.warn(`[บันทึก] Failed to process image for item ${i + 1}`);
                }
            }
        }
    }

    return formData;
};
