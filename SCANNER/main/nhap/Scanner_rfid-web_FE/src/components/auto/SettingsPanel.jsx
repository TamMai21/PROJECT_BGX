import React from 'react';
import { X } from 'lucide-react';

const SettingsPanel = ({ config, setConfig, onClose }) => {
    return (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-slate-200">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-800">
                    Cài đặt hệ thống
                </h3>
                <button
                    onClick={onClose}
                    className="text-slate-400 hover:text-slate-600 p-1"
                >
                    <X size={20} />
                </button>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                {/* Max FPS Slider */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                        Max FPS:{" "}
                        <span className="text-blue-600 font-semibold">
                            {config.maxFps}
                        </span>
                    </label>
                    <input
                        type="range"
                        min="10"
                        max="60"
                        value={config.maxFps}
                        onChange={(e) =>
                            setConfig((prev) => ({
                                ...prev,
                                maxFps: parseInt(e.target.value),
                            }))
                        }
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-slate-500 mt-1">
                        <span>10</span>
                        <span>60</span>
                    </div>
                </div>

                {/* Confidence Slider */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                        Confidence:{" "}
                        <span className="text-green-600 font-semibold">
                            {config.confidence}
                        </span>
                    </label>
                    <input
                        type="range"
                        min="0.1"
                        max="0.9"
                        step="0.05"
                        value={config.confidence}
                        onChange={(e) =>
                            setConfig((prev) => ({
                                ...prev,
                                confidence: parseFloat(e.target.value),
                            }))
                        }
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-slate-500 mt-1">
                        <span>0.1</span>
                        <span>0.9</span>
                    </div>
                </div>

                {/* Toggle Settings */}
                <div className="md:col-span-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Sound Toggle */}
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-medium text-slate-700">
                                Âm thanh thông báo
                            </label>
                            <button
                                onClick={() =>
                                    setConfig((prev) => ({
                                        ...prev,
                                        enableSound: !prev.enableSound,
                                    }))
                                }
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${config.enableSound ? "bg-blue-600" : "bg-slate-200"
                                    }`}
                            >
                                <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${config.enableSound ? "translate-x-6" : "translate-x-1"
                                        }`}
                                />
                            </button>
                        </div>

                        {/* Catch Event Alert Toggle */}
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-medium text-slate-700">
                                Cảnh báo xe vào
                            </label>
                            <button
                                onClick={() =>
                                    setConfig((prev) => ({
                                        ...prev,
                                        enableCatchEventAlert: !prev.enableCatchEventAlert,
                                    }))
                                }
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${config.enableCatchEventAlert
                                        ? "bg-orange-600"
                                        : "bg-slate-200"
                                    }`}
                            >
                                <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${config.enableCatchEventAlert
                                            ? "translate-x-6"
                                            : "translate-x-1"
                                        }`}
                                />
                            </button>
                        </div>

                        {/* Sync Mode Toggle */}
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-medium text-slate-700">
                                Đồng bộ camera
                            </label>
                            <button
                                onClick={() =>
                                    setConfig((prev) => ({
                                        ...prev,
                                        syncMode: !prev.syncMode,
                                    }))
                                }
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${config.syncMode ? "bg-purple-600" : "bg-slate-200"
                                    }`}
                            >
                                <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${config.syncMode ? "translate-x-6" : "translate-x-1"
                                        }`}
                                />
                            </button>
                        </div>

                        {/* Auto Detect Plate Toggle */}
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-medium text-slate-700">
                                Tự động detect biển số
                            </label>
                            <button
                                onClick={() =>
                                    setConfig((prev) => ({
                                        ...prev,
                                        autoDetectPlate: !prev.autoDetectPlate,
                                    }))
                                }
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${config.autoDetectPlate ? "bg-indigo-600" : "bg-slate-200"
                                    }`}
                            >
                                <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${config.autoDetectPlate ? "translate-x-6" : "translate-x-1"
                                        }`}
                                />
                            </button>
                        </div>
                    </div>

                    <div className="mt-4 text-sm text-slate-600 bg-slate-50 p-3 rounded-lg">
                        <strong>Tự động detect biển số:</strong> Khi bật, hệ thống sẽ
                        tự động chụp ảnh và nhận dạng biển số mỗi khi phát hiện xe vào.
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SettingsPanel;
