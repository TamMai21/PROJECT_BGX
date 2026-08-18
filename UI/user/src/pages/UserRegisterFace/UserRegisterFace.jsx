import React, { useState, useRef, useEffect } from 'react';
import { registerFace, recognizeFace, clearFaceDatabase } from '../../services/userServices';
import './UserRegisterFace.css';

function UserRegisterFace() {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [isRegistering, setIsRegistering] = useState(false);
    const [isMonitoring, setIsMonitoring] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [progress, setProgress] = useState(0);
    const [userName, setUserName] = useState('');
    const [status, setStatus] = useState({ message: '', type: '' });
    const [detectedFaces, setDetectedFaces] = useState([]);
    const [stream, setStream] = useState(null);
    const [capturedImages, setCapturedImages] = useState([]);

    const steps = [
        { name: 'center', instruction: 'Nhìn thẳng vào camera', duration: 4000 },
        { name: 'left', instruction: 'Quay đầu sang trái', duration: 4000 },
        { name: 'right', instruction: 'Quay đầu sang phải', duration: 4000 },
        { name: 'up', instruction: 'Ngẩng đầu lên', duration: 4000 },
        { name: 'down', instruction: 'Cúi đầu xuống', duration: 4000 }
    ];

    useEffect(() => {
        return () => {
            stopCamera();
        };
    }, []);

    const startCamera = async () => {
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({
                video: { width: 640, height: 480, facingMode: 'user' }
            });

            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
                setStream(mediaStream);
            }

            return mediaStream;
        } catch (error) {
            setStatus({
                message: 'Không thể truy cập camera: ' + error.message,
                type: 'error'
            });
            throw error;
        }
    };

    const stopCamera = () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            setStream(null);
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
    };

    const captureImage = () => {
        const canvas = canvasRef.current;
        const video = videoRef.current;

        if (canvas && video) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;

            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0);

            return canvas.toDataURL('image/jpeg', 0.8);
        }
        return null;
    };

    const startRegistration = async () => {
        if (!userName.trim()) {
            setStatus({ message: 'Vui lòng nhập tên của bạn', type: 'error' });
            return;
        }

        try {
            await startCamera();
            setIsRegistering(true);
            setCurrentStep(0);
            setProgress(0);
            setCapturedImages([]);
            setStatus({ message: 'Bắt đầu đăng ký khuôn mặt...', type: 'warning' });

            processRegistrationSteps();
        } catch (error) {
            setStatus({ message: 'Lỗi khởi động camera', type: 'error' });
        }
    };

    const processRegistrationSteps = async () => {
        for (let i = 0; i < steps.length; i++) {
            if (!isRegistering) break;

            setCurrentStep(i);
            setStatus({
                message: `Bước ${i + 1}/${steps.length}: ${steps[i].instruction}`,
                type: 'warning'
            });

            // Wait for user to position
            await new Promise(resolve => setTimeout(resolve, 2000));

            // Capture multiple images for this step
            const stepImages = [];
            for (let j = 0; j < 3; j++) {
                await new Promise(resolve => setTimeout(resolve, 500));
                const image = captureImage();
                if (image) {
                    stepImages.push({
                        step: steps[i].name,
                        image: image,
                        timestamp: new Date().toISOString()
                    });
                }
            }

            setCapturedImages(prev => [...prev, ...stepImages]);
            setProgress(((i + 1) / steps.length) * 100);

            setStatus({
                message: `✓ Đã ghi nhận ${steps[i].instruction.toLowerCase()}`,
                type: 'success'
            });

            await new Promise(resolve => setTimeout(resolve, 1000));
        }

        if (isRegistering) {
            await submitRegistration();
        }
    };

    const submitRegistration = async () => {
        try {
            setStatus({ message: 'Đang xử lý và lưu dữ liệu...', type: 'warning' });

            const registrationData = {
                name: userName.trim(),
                images: capturedImages,
                registeredAt: new Date().toISOString()
            };

            const response = await registerFace(registrationData);

            if (response && response.data && response.data.success) {
                setStatus({
                    message: `🎉 Đăng ký thành công! Khuôn mặt của ${userName} đã được lưu.`,
                    type: 'success'
                });
                resetRegistration();
            } else {
                throw new Error(response?.data?.message || 'Đăng ký thất bại');
            }
        } catch (error) {
            console.error('Error at submitRegistration:', error);
            setStatus({
                message: 'Lỗi đăng ký: ' + (error.response?.data?.message || error.message),
                type: 'error'
            });
        }
    };

    const resetRegistration = () => {
        setIsRegistering(false);
        setCurrentStep(0);
        setProgress(0);
        setCapturedImages([]);
        stopCamera();
    };

    const startMonitoring = async () => {
        try {
            await startCamera();
            setIsMonitoring(true);
            setDetectedFaces([]);
            setStatus({ message: '🔍 Đang giám sát...', type: 'warning' });

            monitoringLoop();
        } catch (error) {
            setStatus({ message: 'Lỗi khởi động giám sát', type: 'error' });
        }
    };

    const monitoringLoop = async () => {
        if (!isMonitoring) return;

        try {
            const image = captureImage();
            if (image) {
                const imageData = {
                    image: image,
                    timestamp: new Date().toISOString()
                };

                const response = await recognizeFace(imageData);

                if (response && response.data && response.data.success && response.data.matches.length > 0) {
                    const newDetections = response.data.matches.map(match => ({
                        ...match,
                        detectedAt: new Date().toLocaleTimeString('vi-VN')
                    }));

                    setDetectedFaces(prev => {
                        const combined = [...newDetections, ...prev];
                        return combined.slice(0, 10); // Keep only last 10 detections
                    });
                }
            }
        } catch (error) {
            console.error('Error at monitoringLoop:', error);
        }

        // Continue monitoring
        setTimeout(monitoringLoop, 1000);
    };

    const stopMonitoring = () => {
        setIsMonitoring(false);
        setDetectedFaces([]);
        setStatus({ message: '⏹️ Đã dừng giám sát', type: 'warning' });
        stopCamera();
    };

    const handleClearDatabase = async () => {
        if (window.confirm('Bạn có chắc chắn muốn xóa toàn bộ database không?')) {
            try {
                const response = await clearFaceDatabase();
                if (response) {
                    setStatus({ message: '🗑️ Đã xóa toàn bộ database', type: 'success' });
                    setDetectedFaces([]);
                }
            } catch (error) {
                console.error('Error at handleClearDatabase:', error);
                setStatus({ message: 'Lỗi xóa database', type: 'error' });
            }
        }
    };

    return (
        <div className="face-recognition-container">
            <div className="nav-tabs">
                <button
                    className={`tab-btn ${!isMonitoring ? 'active' : ''}`}
                    onClick={() => !isRegistering && !isMonitoring && setIsMonitoring(false)}
                >
                    Đăng Ký Khuôn Mặt
                </button>
                <button
                    className={`tab-btn ${isMonitoring ? 'active' : ''}`}
                    onClick={() => !isRegistering && setIsMonitoring(true)}
                >
                    Giám Sát
                </button>
            </div>

            {!isMonitoring ? (
                // Registration Tab
                <div className="registration-tab">
                    <h2>🔐 Đăng Ký Khuôn Mặt</h2>
                    <p className="subtitle">Quay đầu theo hướng dẫn để ghi nhận đặc điểm sinh học</p>

                    <div className="video-container">
                        <video
                            ref={videoRef}
                            autoPlay
                            muted
                            playsInline
                            className={`video-feed step-${currentStep}`}
                        />
                        <canvas ref={canvasRef} style={{ display: 'none' }} />
                    </div>

                    {status.message && (
                        <div className={`status ${status.type}`}>
                            {status.message}
                        </div>
                    )}

                    <div className="progress-bar">
                        <div
                            className="progress-fill"
                            style={{ width: `${progress}%` }}
                        />
                    </div>

                    <input
                        type="text"
                        value={userName}
                        onChange={(e) => setUserName(e.target.value)}
                        placeholder="Nhập tên của bạn..."
                        className="name-input"
                        disabled={isRegistering}
                        maxLength={50}
                    />

                    <div className="controls">
                        {!isRegistering ? (
                            <button
                                onClick={startRegistration}
                                className="btn primary"
                                disabled={!userName.trim()}
                            >
                                Bắt Đầu Đăng Ký
                            </button>
                        ) : (
                            <button
                                onClick={resetRegistration}
                                className="btn secondary"
                            >
                                Dừng Đăng Ký
                            </button>
                        )}
                    </div>
                </div>
            ) : (
                // Monitoring Tab
                <div className="monitoring-tab">
                    <h2>👁️ Giám Sát Khuôn Mặt</h2>
                    <p className="subtitle">Phát hiện và nhận diện khuôn mặt trong thời gian thực</p>

                    <div className="video-container">
                        <video
                            ref={videoRef}
                            autoPlay
                            muted
                            playsInline
                            className="video-feed"
                        />
                        <canvas ref={canvasRef} style={{ display: 'none' }} />
                    </div>

                    {status.message && (
                        <div className={`status ${status.type}`}>
                            {status.message}
                        </div>
                    )}

                    <div className="controls">
                        {!isMonitoring ? (
                            <button onClick={startMonitoring} className="btn primary">
                                Bắt Đầu Giám Sát
                            </button>
                        ) : (
                            <button onClick={stopMonitoring} className="btn secondary">
                                Dừng Giám Sát
                            </button>
                        )}
                        <button onClick={handleClearDatabase} className="btn danger">
                            Xóa Database
                        </button>
                    </div>

                    <div className="detected-faces">
                        {detectedFaces.map((face, index) => (
                            <div key={index} className="detected-face">
                                <h4>🎯 Phát hiện: {face.name}</h4>
                                <p>Độ tin cậy: {(face.confidence * 100).toFixed(1)}%</p>
                                <p>Thời gian: {face.detectedAt}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export default UserRegisterFace;