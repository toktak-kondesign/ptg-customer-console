// import Image from "next/image";
import { Image } from 'antd';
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
        handlerDeleteImageByKey(key, serviceReqAssign_id);
      }
    });
  };

  const handlerDeleteImageByKey = async (key: any, serviceReqAssign_id: any) => {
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
    <>
      <style jsx global>{`
        .ant-image-preview-toolbar,
        .ant-image-preview-toolbar-wrapper,
        .ant-image-preview-toolbar-wrapper .ant-image-preview-toolbar {
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          pointer-events: none !important;
        }
        .ant-image-preview-img {
          max-width: 90% !important;
          max-height: 90% !important;
          object-fit: contain !important;
        }
      `}</style>
      <div className="relative w-32 h-32 border rounded-lg bg-gray-100 flex items-center justify-center overflow-hidden" style={style}>
        <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Image
            width="100%"
            height="100%"
            src={image.img}
            alt={`Preview ${image.key + 1}`}
            preview={{
              mask: (
                <div className="flex items-center justify-center">
                  <FontAwesomeIcon icon={faEye} className="text-white text-lg" />
                </div>
              ),
              maskClassName: "bg-black bg-opacity-50 rounded-lg"
            }}
            style={{
              objectFit: "contain",
              cursor: "pointer",
              borderRadius: "8px",
              width: "100%",
              height: "100%",
              backgroundColor: "#f3f4f6"
            }}
          />
          {isDelete && (
            <button
              type="button"
              style={{
                position: "absolute",
                top: 4,
                right: 4,
                background: "red",
                color: "white",
                border: "2px solid white",
                borderRadius: "50%",
                width: 24,
                height: 24,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
                zIndex: 10
              }}
              onClick={() => handleDeleteImage(image.key)}
              title="ลบรูปภาพ"
            >
              <FontAwesomeIcon icon={faTrashAlt} style={{ fontSize: 10 }} />
            </button>
          )}
        </div>
      </div>
    </>
  );
};

export default ShowImage;