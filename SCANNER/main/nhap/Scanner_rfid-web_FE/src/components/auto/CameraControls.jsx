import React from 'react';
import {
    Video,
    Camera,
    Square,
    Play,
    Webcam,
    CheckCircle,
    Zap,
    Settings
} from 'lucide-react';

const CameraControls = ({
    availableCameras,
    selectedCamera,
    showCameraSelector,
    setShowCameraSelector,
    handleCameraChange,
    isLocalStreaming1,
    isLocalStreaming3,
    isServerStreaming,
    yoloConnected,
    config,
    isDetectingPlate,
    vehicleEntryData,
    onStartLocalCamera1,
    onStartLocalCamera3,
    onStartServerStream,
    onStopServerStream,
    onCaptureAndDetectPlate,
    onTestCatchEvent,
    onTestVehicleExit,
    onStopLocalStream1,
    onStopLocalStream3,
    onDebugInfo,
    showSettings,
    setShowSettings
}) => {
    return (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-slate-200">
            <div className="flex flex-wrap gap-3 items-center justify-between">
                <div className="flex flex-wrap gap-3">
                    {/* Camera Selector */}
                    <div className="relative">
                        <button
                            onClick={() => setShowCameraSelector(!showCameraSelector)}
                            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
                        >
                            <Video size={18} />
                            Camera {parseInt(selectedCamera) + 1}
                        </button>
                        {showCameraSelector && (
                            <div
                                className="absolute bottom-full left-0 mb-2 bg-white border border-slate-200 rounded-lg shadow-lg min-w-48"
                                style={{ zIndex: 1000 }}
                            >
                                {availableCameras.map((camera) => (
                                    <button
                                        key={camera.index}
                                        onClick={() => {
                                            handleCameraChange(camera.index);
                                            setShowCameraSelector(false);
                                        }}
                                        className={`w-full text-left px-4 py-2 hover:bg-slate-50 ${selectedCamera === camera.index
                                                ? "bg-indigo-50 text-indigo-700 font-medium"
                                                : "text-slate-700"
                                            } first:rounded-t-lg last:rounded-b-lg`}
                                    >
                                        <div className="flex items-center gap-2">
                                            <Webcam size={16} />
                                            <span>{camera.label}</span>
                                            {selectedCamera === camera.index && (
                                                <CheckCircle size={16} className="ml-auto" />
                                            )}
                                        </div>
                                    </button>
                                ))}
                                <button
                                    onClick={() => {
                                        handleCameraChange("1");
                                        setShowCameraSelector(false);
                                    }}
                                    className={`w-full text-left px-4 py-2 hover:bg-slate-50 ${selectedCamera === "1"
                                            ? "bg-indigo-50 text-indigo-700 font-medium"
                                            : "text-slate-700"
                                        } rounded-b-lg`}
                                >
                                    <div className="flex items-center gap-2">
                                        <Zap size={16} />
                                        <span>Cam 2 (YOLO)</span>
                                        {selectedCamera === "1" && (
                                            <CheckCircle size={16} className="ml-auto" />
                                        )}
                                    </div>
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Camera Start Buttons */}
                    <button
                        onClick={onStartLocalCamera1}
                        disabled={isLocalStreaming1}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
                    >
                        <Camera size={18} />
                        {isLocalStreaming1 ? "Cam 1 đang bật" : "Bật Cam 1 (Droidcam)"}
                    </button>

                    <button
                        onClick={onStartLocalCamera3}
                        disabled={isLocalStreaming3}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
                    >
                        <Camera size={18} />
                        {isLocalStreaming3 ? "Cam 3 đang bật" : "Bật Cam 3 (Webcam)"}
                    </button>

                    {/* YOLO Control */}
                    {!config.syncMode && (
                        <button
                            onClick={isServerStreaming ? onStopServerStream : onStartServerStream}
                            disabled={!yoloConnected}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed ${isServerStreaming
                                    ? "bg-red-600 text-white hover:bg-red-700"
                                    : "bg-green-600 text-white hover:bg-green-700"
                                }`}
                        >
                            {isServerStreaming ? <Square size={18} /> : <Play size={18} />}
                            {isServerStreaming ? "Dừng YOLO" : "Bắt đầu YOLO"}
                        </button>
                    )}

                    {/* Action Buttons */}
                    <button
                        onClick={onCaptureAndDetectPlate}
                        disabled={
                            selectedCamera === "1" ||
                            !(isLocalStreaming1 || isLocalStreaming3) ||
                            isDetectingPlate
                        }
                        className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
                    >
                        <Camera size={18} />
                        {isDetectingPlate ? "Đang detect..." : "Detect Biển số"}
                    </button>

                    <button
                        onClick={onTestCatchEvent}
                        className="flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors font-medium"
                    >
                        Test Xe VÀO
                    </button>

                    <button
                        onClick={onTestVehicleExit}
                        disabled={!vehicleEntryData}
                        className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
                    >
                        Test Xe RA
                    </button>

                    {/* Stop Buttons */}
                    <button
                        onClick={onStopLocalStream1}
                        disabled={!isLocalStreaming1}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
                    >
                        <Square size={18} />
                        Dừng Cam 1
                    </button>

                    <button
                        onClick={onStopLocalStream3}
                        disabled={!isLocalStreaming3}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
                    >
                        <Square size={18} />
                        Dừng Cam 3
                    </button>

                    <button
                        onClick={onDebugInfo}
                        className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
                    >
                        Debug
                    </button>
                </div>

                {/* Settings Button */}
                <button
                    onClick={() => setShowSettings(!showSettings)}
                    className="flex items-center gap-2 px-3 py-2 text-slate-600 hover:text-slate-800 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                    <Settings size={18} />
                    Cài đặt
                </button>
            </div>
        </div>
    );
};

export default CameraControls;
