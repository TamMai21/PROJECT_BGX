import React, { useState, useRef, useEffect } from 'react';
import { Camera, User, Eye, EyeOff, Trash2, RotateCcw, CheckCircle, AlertCircle } from 'lucide-react';
import { toApiResponse } from '../../dto/apiResponse';

const FaceRecognitionApp = () => {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [currentTab, setCurrentTab] = useState('register');

    // Registration state
    const [isRegistering, setIsRegistering] = useState(false);
    const [userName, setUserName] = useState('');
    const [currentStep, setCurrentStep] = useState(0);
    const [progress, setProgress] = useState(0);
    const [capturedImages, setCapturedImages] = useState([]);

    // Monitoring state
    const [isMonitoring, setIsMonitoring] = useState(false);
    const [detectedFaces, setDetectedFaces] = useState([]);

    // Common state
    const [status, setStatus] = useState({ message: '', type: '' });
    const [stream, setStream] = useState(null);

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

    // API calls
    const registerFace = async (data) => {
        const response = await fetch('/api/face/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/vnd.bgx.v2+json' },
            body: JSON.stringify(data)
        });
        return toApiResponse(await response.json(), response.status);
    };

    const recognizeFace = async (data) => {
        const response = await fetch('/api/face/recognize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/vnd.bgx.v2+json' },
            body: JSON.stringify(data)
        });
        return toApiResponse(await response.json(), response.status);
    };

    const clearDatabase = async () => {
        const response = await fetch('/api/face/clear-database', {
            method: 'DELETE',
            headers: { Accept: 'application/vnd.bgx.v2+json' }
        });
        return toApiResponse(await response.json(), response.status);
    };

    // Camera functions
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

    // Registration functions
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

            await new Promise(resolve => setTimeout(resolve, 2000));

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

            if (response.ok) {
                setStatus({
                    message: `🎉 Đăng ký thành công! Khuôn mặt của ${userName} đã được lưu.`,
                    type: 'success'
                });
                resetRegistration();
            } else {
                throw new Error(response.message || 'Đăng ký thất bại');
            }
        } catch (error) {
            setStatus({
                message: 'Lỗi đăng ký: ' + error.message,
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

    // Monitoring functions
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

                if (response.ok && response.data.matches && response.data.matches.length > 0) {
                    const newDetections = response.data.matches.map(match => ({
                        ...match,
                        detectedAt: new Date().toLocaleTimeString('vi-VN')
                    }));

                    setDetectedFaces(prev => {
                        const combined = [...newDetections, ...prev];
                        return combined.slice(0, 10);
                    });
                }
            }
        } catch (error) {
            console.error('Error at monitoringLoop:', error);
        }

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
                const response = await clearDatabase();
                if (response.ok) {
                    setStatus({ message: '🗑️ Đã xóa toàn bộ database', type: 'success' });
                    setDetectedFaces([]);
                }
            } catch (error) {
                setStatus({ message: 'Lỗi xóa database', type: 'error' });
            }
        }
    };

    const getStepClass = (stepIndex) => {
        if (currentStep === stepIndex && isRegistering) {
            return 'ring-4 ring-blue-400 ring-opacity-50';
        }
        return '';
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-gray-800 mb-2">
                        🔐 Hệ Thống Nhận Diện Khuôn Mặt
                    </h1>
                    <p className="text-gray-600">Đăng ký và giám sát khuôn mặt thông minh</p>
                </div>

                {/* Tab Navigation */}
                <div className="bg-white rounded-lg shadow-md mb-6">
                    <div className="flex">
                        <button
                            className={`flex-1 py-4 px-6 text-center font-medium rounded-l-lg transition-colors ${currentTab === 'register'
                                    ? 'bg-blue-500 text-white'
                                    : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                                }`}
                            onClick={() => {
                                if (!isRegistering && !isMonitoring) {
                                    setCurrentTab('register');
                                    stopCamera();
                                }
                            }}
                            disabled={isRegistering || isMonitoring}
                        >
                            <User className="inline mr-2" size={20} />
                            Đăng Ký Khuôn Mặt
                        </button>
                        <button
                            className={`flex-1 py-4 px-6 text-center font-medium rounded-r-lg transition-colors ${currentTab === 'monitor'
                                    ? 'bg-blue-500 text-white'
                                    : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                                }`}
                            onClick={() => {
                                if (!isRegistering && !isMonitoring) {
                                    setCurrentTab('monitor');
                                    stopCamera();
                                }
                            }}
                            disabled={isRegistering || isMonitoring}
                        >
                            <Eye className="inline mr-2" size={20} />
                            Giám Sát Khuôn Mặt
                        </button>
                    </div>
                </div>

                {/* Main Content */}
                <div className="bg-white rounded-lg shadow-md p-6">
                    {currentTab === 'register' ? (
                        // Registration Tab
                        <div className="space-y-6">
                            <div className="text-center">
                                <h2 className="text-2xl font-bold text-gray-800 mb-2">
                                    🔐 Đăng Ký Khuôn Mặt
                                </h2>
                                <p className="text-gray-600">
                                    Quay đầu theo hướng dẫn để ghi nhận đặc điểm sinh học
                                </p>
                            </div>

                            {/* Video Container */}
                            <div className="relative bg-gray-100 rounded-lg overflow-hidden">
                                <video
                                    ref={videoRef}
                                    autoPlay
                                    muted
                                    playsInline
                                    className={`w-full h-80 object-cover ${getStepClass(currentStep)}`}
                                />
                                <canvas ref={canvasRef} className="hidden" />

                                {/* Step Indicator */}
                                {isRegistering && (
                                    <div className="absolute top-4 left-4 bg-black bg-opacity-75 text-white px-4 py-2 rounded">
                                        Bước {currentStep + 1}/{steps.length}: {steps[currentStep]?.instruction}
                                    </div>
                                )}
                            </div>

                            {/* Status Message */}
                            {status.message && (
                                <div className={`p-4 rounded-lg flex items-center gap-2 ${status.type === 'error' ? 'bg-red-50 text-red-700 border border-red-200' :
                                        status.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' :
                                            'bg-yellow-50 text-yellow-700 border border-yellow-200'
                                    }`}>
                                    {status.type === 'error' ? <AlertCircle size={20} /> : <CheckCircle size={20} />}
                                    {status.message}
                                </div>
                            )}

                            {/* Progress Bar */}
                            <div className="w-full bg-gray-200 rounded-full h-3">
                                <div
                                    className="bg-blue-500 h-3 rounded-full transition-all duration-500"
                                    style={{ width: `${progress}%` }}
                                />
                            </div>

                            {/* Name Input */}
                            <input
                                type="text"
                                value={userName}
                                onChange={(e) => setUserName(e.target.value)}
                                placeholder="Nhập tên của bạn..."
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                disabled={isRegistering}
                                maxLength={50}
                            />

                            {/* Controls */}
                            <div className="flex gap-4 justify-center">
                                {!isRegistering ? (
                                    <button
                                        onClick={startRegistration}
                                        className="px-8 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                        disabled={!userName.trim()}
                                    >
                                        <Camera size={20} />
                                        Bắt Đầu Đăng Ký
                                    </button>
                                ) : (
                                    <button
                                        onClick={resetRegistration}
                                        className="px-8 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center gap-2"
                                    >
                                        <EyeOff size={20} />
                                        Dừng Đăng Ký
                                    </button>
                                )}
                            </div>
                        </div>
                    ) : (
                        // Monitoring Tab
                        <div className="space-y-6">
                            <div className="text-center">
                                <h2 className="text-2xl font-bold text-gray-800 mb-2">
                                    👁️ Giám Sát Khuôn Mặt
                                </h2>
                                <p className="text-gray-600">
                                    Phát hiện và nhận diện khuôn mặt trong thời gian thực
                                </p>
                            </div>

                            {/* Video Container */}
                            <div className="relative bg-gray-100 rounded-lg overflow-hidden">
                                <video
                                    ref={videoRef}
                                    autoPlay
                                    muted
                                    playsInline
                                    className="w-full h-80 object-cover"
                                />
                                <canvas ref={canvasRef} className="hidden" />

                                {/* Monitoring Indicator */}
                                {isMonitoring && (
                                    <div className="absolute top-4 left-4 bg-green-500 text-white px-4 py-2 rounded flex items-center gap-2">
                                        <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                                        Đang giám sát
                                    </div>
                                )}
                            </div>

                            {/* Status Message */}
                            {status.message && (
                                <div className={`p-4 rounded-lg flex items-center gap-2 ${status.type === 'error' ? 'bg-red-50 text-red-700 border border-red-200' :
                                        status.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' :
                                            'bg-yellow-50 text-yellow-700 border border-yellow-200'
                                    }`}>
                                    {status.type === 'error' ? <AlertCircle size={20} /> : <CheckCircle size={20} />}
                                    {status.message}
                                </div>
                            )}

                            {/* Controls */}
                            <div className="flex gap-4 justify-center">
                                {!isMonitoring ? (
                                    <button
                                        onClick={startMonitoring}
                                        className="px-8 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center gap-2"
                                    >
                                        <Eye size={20} />
                                        Bắt Đầu Giám Sát
                                    </button>
                                ) : (
                                    <button
                                        onClick={stopMonitoring}
                                        className="px-8 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center gap-2"
                                    >
                                        <EyeOff size={20} />
                                        Dừng Giám Sát
                                    </button>
                                )}
                                <button
                                    onClick={handleClearDatabase}
                                    className="px-8 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors flex items-center gap-2"
                                >
                                    <Trash2 size={20} />
                                    Xóa Database
                                </button>
                            </div>

                            {/* Detected Faces */}
                            {detectedFaces.length > 0 && (
                                <div className="space-y-3">
                                    <h3 className="text-lg font-semibold text-gray-800">
                                        🎯 Danh sách phát hiện gần đây
                                    </h3>
                                    <div className="grid gap-3 max-h-60 overflow-y-auto">
                                        {detectedFaces.map((face, index) => (
                                            <div
                                                key={index}
                                                className="bg-green-50 border border-green-200 rounded-lg p-4 flex justify-between items-center"
                                            >
                                                <div>
                                                    <h4 className="font-semibold text-green-800">
                                                        🎯 {face.name}
                                                    </h4>
                                                    <p className="text-green-600">
                                                        Độ tin cậy: {(face.confidence * 100).toFixed(1)}%
                                                    </p>
                                                </div>
                                                <div className="text-right text-sm text-green-600">
                                                    {face.detectedAt}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default FaceRecognitionApp;