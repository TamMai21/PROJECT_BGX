import React from 'react';
import { Camera, Play, Square, Video, Webcam, CheckCircle, Settings } from 'lucide-react';

const CameraControls3 = ({
    availableCameras,
    selectedCamera,
    showCameraSelector,
    setShowCameraSelector,
    handleCameraChange,
    startLocalCamera,
    isLocalStreaming,
    config,
    isServerStreaming,
    startServerStream,
    stopServerStream,
    isConnected,
    captureAndDetectPlate,
    isDetectingPlate,
    testCatchEvent,
    stopLocalStream,
    debugInfo,
    showSettings,
    setShowSettings
}) => {
    return (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-slate-200">
            <div className="flex flex-wrap gap-3 items-center justify-between">
                <div className="flex flex-wrap gap-3">
                    <div className="relative">
                        <button
                            onClick={() => setShowCameraSelector(!showCameraSelector)}
                            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
                        >
                            <Video size={18} />
                            Camera {parseInt(selectedCamera) + 1}
                        </button>
                        {showCameraSelector && (
                            <div className="absolute top-full left-0 mt-2 bg-white border border-slate-200 rounded-lg shadow-lg z-10 min-w-48">
                                {availableCameras.map((camera) => (
                                    <button
                                        key={camera.index}
                                        onClick={() => {
                                            handleCameraChange(camera.index);
                                            setShowCameraSelector(false);
                                        }}
                                        className={`w-full text-left px-4 py-2 hover:bg-slate-50 ${selectedCamera === camera.index
                                            ? 'bg-indigo-50 text-indigo-700 font-medium'
                                            : 'text-slate-700'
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
                            </div>
                        )}
                    </div>

                    <button
                        onClick={startLocalCamera}
                        disabled={isLocalStreaming}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
                    >
                        <Camera size={18} />
                        {isLocalStreaming ? 'Camera đang bật' : 'Bật Camera'}
                    </button>

                    {!config.syncMode && (
                        <button
                            onClick={isServerStreaming ? stopServerStream : startServerStream}
                            disabled={!isConnected}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed ${isServerStreaming
                                ? 'bg-red-600 text-white hover:bg-red-700'
                                : 'bg-green-600 text-white hover:bg-green-700'
                                }`}
                        >
                            {isServerStreaming ? <Square size={18} /> : <Play size={18} />}
                            {isServerStreaming ? 'Dừng YOLO' : 'Bắt đầu YOLO'}
                        </button>
                    )}

                    <button
                        onClick={captureAndDetectPlate}
                        disabled={!isLocalStreaming || isDetectingPlate}
                        className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
                    >
                        <Camera size={18} />
                        {isDetectingPlate ? 'Đang detect...' : 'Detect Biển số'}
                    </button>

                    <button
                        onClick={testCatchEvent}
                        className="flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors font-medium"
                    >
                        Test Catch Event
                    </button>

                    <button
                        onClick={stopLocalStream}
                        disabled={!isLocalStreaming}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
                    >
                        <Square size={18} />
                        Dừng Camera
                    </button>

                    <button
                        onClick={debugInfo}
                        className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
                    >
                        Debug
                    </button>
                </div>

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

export default CameraControls3;
