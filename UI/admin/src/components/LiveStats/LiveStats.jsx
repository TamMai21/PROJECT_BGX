import React, { useState, useEffect } from 'react';

const LiveStats = () => {
    const [liveData, setLiveData] = useState({
        onlineUsers: 0,
        carsInParking: 0,
        todayBookings: 0,
        systemStatus: 'online'
    });

    useEffect(() => {
        // Simulate real-time data updates
        const interval = setInterval(() => {
            setLiveData(prev => ({
                ...prev,
                onlineUsers: Math.floor(Math.random() * 50) + 100,
                carsInParking: Math.floor(Math.random() * 20) + 160,
                todayBookings: Math.floor(Math.random() * 10) + 45
            }));
        }, 3000);

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="live-stats-container">
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0">Thống kê trực tiếp</h5>
                <div className="live-indicator">
                    <span className="live-dot"></span>
                    <small>Trực tiếp</small>
                </div>
            </div>
            
            <div className="row g-3">
                <div className="col-6">
                    <div className="live-stat-item">
                        <div className="live-stat-icon text-primary">
                            <i className="fas fa-users"></i>
                        </div>
                        <div className="live-stat-content">
                            <h6>{liveData.onlineUsers}</h6>
                            <small>Người dùng online</small>
                        </div>
                    </div>
                </div>
                
                <div className="col-6">
                    <div className="live-stat-item">
                        <div className="live-stat-icon text-success">
                            <i className="fas fa-car"></i>
                        </div>
                        <div className="live-stat-content">
                            <h6>{liveData.carsInParking}</h6>
                            <small>Xe đang đỗ</small>
                        </div>
                    </div>
                </div>
                
                <div className="col-6">
                    <div className="live-stat-item">
                        <div className="live-stat-icon text-warning">
                            <i className="fas fa-calendar-check"></i>
                        </div>
                        <div className="live-stat-content">
                            <h6>{liveData.todayBookings}</h6>
                            <small>Đặt chỗ hôm nay</small>
                        </div>
                    </div>
                </div>
                
                <div className="col-6">
                    <div className="live-stat-item">
                        <div className={`live-stat-icon ${liveData.systemStatus === 'online' ? 'text-success' : 'text-danger'}`}>
                            <i className="fas fa-server"></i>
                        </div>
                        <div className="live-stat-content">
                            <h6>{liveData.systemStatus === 'online' ? 'Online' : 'Offline'}</h6>
                            <small>Trạng thái hệ thống</small>
                        </div>
                    </div>
                </div>
            </div>
            
            <style jsx>{`
                .live-stats-container {
                    padding: 20px;
                    background: white;
                    border-radius: 12px;
                    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                }
                
                .live-indicator {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    color: #28a745;
                    font-weight: 500;
                }
                
                .live-dot {
                    width: 8px;
                    height: 8px;
                    background: #28a745;
                    border-radius: 50%;
                    animation: pulse 2s infinite;
                }
                
                @keyframes pulse {
                    0% {
                        transform: scale(0.95);
                        box-shadow: 0 0 0 0 rgba(40, 167, 69, 0.7);
                    }
                    
                    70% {
                        transform: scale(1);
                        box-shadow: 0 0 0 10px rgba(40, 167, 69, 0);
                    }
                    
                    100% {
                        transform: scale(0.95);
                        box-shadow: 0 0 0 0 rgba(40, 167, 69, 0);
                    }
                }
                
                .live-stat-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 15px;
                    background: #f8f9fa;
                    border-radius: 8px;
                    transition: all 0.3s ease;
                }
                
                .live-stat-item:hover {
                    background: #e9ecef;
                    transform: translateY(-2px);
                }
                
                .live-stat-icon {
                    width: 35px;
                    height: 35px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: rgba(var(--bs-primary-rgb), 0.1);
                    border-radius: 6px;
                    font-size: 1.1rem;
                }
                
                .live-stat-content h6 {
                    margin: 0;
                    font-weight: 600;
                    font-size: 1.1rem;
                    color: #2d3748;
                }
                
                .live-stat-content small {
                    color: #718096;
                    font-size: 0.8rem;
                }
            `}</style>
        </div>
    );
};

export default LiveStats;
