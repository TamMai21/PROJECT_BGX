import React, { useRef, useEffect, useState } from "react";

function CameraCapture() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [result, setResult] = useState(null);
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [stream, setStream] = useState(null);
  const [error, setError] = useState(null);

  // Lấy danh sách camera
  useEffect(() => {
    // Yêu cầu quyền truy cập camera trước
    navigator.mediaDevices.getUserMedia({ video: true })
      .then((tempStream) => {
        // Dừng stream tạm thời
        tempStream.getTracks().forEach(track => track.stop());

        // Lấy danh sách thiết bị
        return navigator.mediaDevices.enumerateDevices();
      })
      .then((deviceInfos) => {
        const videoDevices = deviceInfos.filter((d) => d.kind === "videoinput");
        setDevices(videoDevices);
        if (videoDevices.length > 0) {
          setSelectedDeviceId(videoDevices[0].deviceId);
        }
      })
      .catch((err) => {
        console.error("Lỗi khi lấy danh sách camera:", err);
        setError("Không thể truy cập camera. Vui lòng cho phép quyền truy cập.");
      });
  }, []);

  // Khởi động camera khi chọn
  useEffect(() => {
    if (!selectedDeviceId) return;

    // Dừng stream cũ nếu có
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }

    const constraints = {
      video: {
        deviceId: { exact: selectedDeviceId },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      }
    };

    navigator.mediaDevices.getUserMedia(constraints)
      .then((newStream) => {
        setStream(newStream);
        if (videoRef.current) {
          videoRef.current.srcObject = newStream;
        }
        setError(null);
      })
      .catch((err) => {
        console.error("Không mở được camera:", err);
        setError("Không thể mở camera: " + err.message);
      });

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [selectedDeviceId]);

  const captureImage = async () => {
    if (!videoRef.current || !canvasRef.current) {
      setError("Camera chưa sẵn sàng");
      return;
    }

    const canvas = canvasRef.current;
    const video = videoRef.current;
    const context = canvas.getContext("2d");

    // Đảm bảo canvas có kích thước đúng
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(async (blob) => {
      if (!blob) {
        setError("Không thể tạo ảnh");
        return;
      }

      const formData = new FormData();
      formData.append("image", blob, "capture.jpg");

      try {
        const res = await fetch("http://localhost:8000/detect", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }

        const data = await res.json();
        setResult(data);
        setError(null);
      } catch (err) {
        console.error("Lỗi khi gửi ảnh:", err);
        setError("Không thể kết nối đến server: " + err.message);
      }
    }, "image/jpeg", 0.95);
  };

  return (
    <div style={{ padding: "20px", fontFamily: "Arial, sans-serif" }}>
      <h1>📷 Camera Capture</h1>

      {error && (
        <div style={{
          padding: "10px",
          backgroundColor: "#fee",
          color: "#c00",
          borderRadius: "5px",
          marginBottom: "15px"
        }}>
          ⚠️ {error}
        </div>
      )}

      <div style={{ marginBottom: "15px" }}>
        <label style={{ fontWeight: "bold", marginRight: "10px" }}>
          Chọn Camera:
        </label>
        <select
          value={selectedDeviceId}
          onChange={(e) => setSelectedDeviceId(e.target.value)}
          style={{
            padding: "8px 12px",
            fontSize: "14px",
            borderRadius: "5px",
            border: "1px solid #ccc"
          }}
        >
          {devices.map((device, idx) => (
            <option key={device.deviceId} value={device.deviceId}>
              {device.label || `Camera ${idx + 1}`}
            </option>
          ))}
        </select>
      </div>

      <div style={{
        border: "2px solid #333",
        borderRadius: "8px",
        overflow: "hidden",
        marginBottom: "15px",
        backgroundColor: "#000"
      }}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          style={{ width: "100%", maxWidth: "640px", display: "block" }}
        />
      </div>

      <canvas
        ref={canvasRef}
        style={{ display: "none" }}
      />

      <button
        onClick={captureImage}
        style={{
          padding: "12px 24px",
          fontSize: "16px",
          fontWeight: "bold",
          backgroundColor: "#007bff",
          color: "white",
          border: "none",
          borderRadius: "5px",
          cursor: "pointer",
          marginBottom: "20px"
        }}
      >
        📸 Chụp & Gửi
      </button>

      {result && (
        <div style={{
          marginTop: "20px",
          padding: "15px",
          backgroundColor: "#f0f8ff",
          borderRadius: "8px",
          border: "1px solid #b0d4ff"
        }}>
          <h2>Kết quả</h2>
          <p><strong>Biển số:</strong> {result.plate || "Không phát hiện"}</p>
          {result.image && (
            <img
              src={`data:image/jpeg;base64,${result.image}`}
              alt="processed"
              style={{
                maxWidth: "100%",
                borderRadius: "5px",
                border: "1px solid #ccc"
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

export default CameraCapture;