import { RecordingProps, InspectionProps } from '@/types/pm';
import { processImageToFile, urlToFile } from './helper';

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

            // check_results = 3 (ระบุเวลา): ส่งเวลาเริ่มต้น/สิ้นสุด
            if (Number(checksheetListInfo?.check_results) === 3) {
                if (item.data_timeStart) {
                    formData.append(`checksheetList_id[${i}][data_timeStart]`, item.data_timeStart);
                }
                if (item.data_timeEnd) {
                    formData.append(`checksheetList_id[${i}][data_timeEnd]`, item.data_timeEnd);
                }
            }

            // Handle images
            if (item.images && item.images.length > 0) {
                // Loop ผ่านรูปทั้งหมด (สูงสุด 3 รูป)
                for (let imgIndex = 0; imgIndex < item.images.length && imgIndex < 3; imgIndex++) {
                    const imageUrl = item.images[imgIndex];
                    let file: File | null = null;

                    try {
                        if (imageUrl.startsWith('data:')) {
                            // If it's a data URL (base64), convert to File
                            const response = await fetch(imageUrl);
                            const blob = await response.blob();
                            // Extract file extension from data URL or default to jpg
                            const mimeMatch = imageUrl.match(/data:([^;]+);/);
                            const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
                            const extension = mimeType.split('/')[1] || 'jpg';
                            const fileName = `image_${i}_${imgIndex}_${Date.now()}.${extension}`;
                            file = new File([blob], fileName, { type: mimeType });
                            console.log(`[บันทึก] Item ${i + 1} image ${imgIndex + 1} added from data URL:`, fileName);
                        } else if (imageUrl.startsWith('blob:')) {
                            // If it's a blob URL, fetch it
                            const response = await fetch(imageUrl);
                            const blob = await response.blob();
                            const fileName = `image_${i}_${imgIndex}_${Date.now()}.${blob.type.split('/')[1] || 'jpg'}`;
                            file = new File([blob], fileName, { type: blob.type });
                            console.log(`[บันทึก] Item ${i + 1} image ${imgIndex + 1} added from blob URL:`, fileName);
                        } else if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
                            // If it's a URL, convert to File
                            const fileName = imageUrl.split('/').pop() || `image_${i}_${imgIndex}_${Date.now()}.jpg`;
                            file = await urlToFile(imageUrl, fileName);
                            if (file) {
                                console.log(`[บันทึก] Item ${i + 1} image ${imgIndex + 1} added from URL:`, fileName);
                            }
                        } else {
                            // If it's already a File object (shouldn't happen but just in case)
                            console.warn(`[บันทึก] Item ${i + 1} image ${imgIndex + 1} format not recognized:`, imageUrl);
                        }

                        // Append file to FormData in array format: checksheetList_id[i][img][0], [img][1], [img][2]
                        if (file) {
                            formData.append(`checksheetList_id[${i}][img][${imgIndex}]`, file);
                        }
                    } catch (error) {
                        console.error(
                            `[บันทึก] Error converting image ${imgIndex + 1} for item ${i + 1}:`,
                            error,
                        );
                    }
                }
            }
        }
    }

    return formData;
};
