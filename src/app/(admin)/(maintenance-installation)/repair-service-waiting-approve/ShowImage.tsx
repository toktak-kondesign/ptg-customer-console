import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashAlt, faEye } from "@fortawesome/free-solid-svg-icons";
import React from "react";
import Swal from "sweetalert2";
import callApi, { API_BASE_URL } from "@/services/api";

interface ShowImageProps {
  image: { img: string; key: any };
  isView?: boolean;
  isDelete?: boolean;
  onView?: (img: string) => void;
  onDelete?: (key: any) => void;
  serviceReqAssign_id?: string;
  style?: React.CSSProperties;
}

const ShowImage: React.FC<ShowImageProps> = ({ image, isView = false, isDelete = false, onView, onDelete, serviceReqAssign_id, style }) => {
  const handleViewImage = (src: string) => {
    window.open(src, "_blank");
  };
  const handleDeleteImage = (key: any) => {
    console.log("key", key);
    Swal.fire({
      title: 'ยืนยันการลบรูปภาพ',
      text: 'คุณต้องการลบรูปภาพนี้หรือไม่',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'ยืนยัน',
      cancelButtonText: 'ยกเลิก',
    }).then((result: any) => {
      console.log("result", result);
      if (result.isConfirmed) {
        handlerDeleteImageByKey(key,serviceReqAssign_id);
      }
    });
  };

  const handlerDeleteImageByKey = async (key: any,serviceReqAssign_id:any) => {
    // repair-service-assign-records/remove-image-in-array-key
    console.log("key", key);
    console.log("serviceReq_id", serviceReqAssign_id);
    const response = await callApi(
      `${API_BASE_URL}/v1/repair-service-assign-records/remove-image-in-array-key`,
      "POST",
      {
        key: key,
        serviceReqAssign_id: serviceReqAssign_id,
      }
    );
    console.log("response", response);
  }
  return (
    <div className="relative w-40 h-40 border rounded-lg bg-white flex flex-col items-center justify-center" style={style}>
      <Image
        src={image.img}
        alt={`Preview ${image.key + 1}`}
        fill
        className="object-contain"
        unoptimized
      />
      <div className="absolute top-2 right-2 flex gap-2">
        {isView && (
          <button
            type="button"
            onClick={() => handleViewImage(image.img)}
            className="bg-white text-blue-600 border border-gray-200 rounded-full p-2 shadow-md hover:shadow-xl transition"
            title="ดูรูปภาพ"
          >
            <FontAwesomeIcon icon={faEye} className="text-lg" />
          </button>
        )}
        {isDelete && (
          <button
            type="button"
            onClick={() => handleDeleteImage && handleDeleteImage(image.key)}
            className="bg-white text-red-600 border border-gray-200 rounded-full p-2 shadow-md hover:shadow-xl transition"
            title="ลบรูปภาพ"
          >
            <FontAwesomeIcon icon={faTrashAlt} className="text-lg" />
          </button>
        )}
      </div>
    </div>
  );
};

export default ShowImage;