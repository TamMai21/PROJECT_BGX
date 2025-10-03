import React from 'react';

const RevenueChart = ({ data, period = '30 ngày' }) => {
    // Sample data for demonstration
    const chartData = [
        { day: 'T2', revenue: 4500000 },
        { day: 'T3', revenue: 5200000 },
        { day: 'T4', revenue: 4800000 },
        { day: 'T5', revenue: 6100000 },
        { day: 'T6', revenue: 7300000 },
        { day: 'T7', revenue: 8200000 },
        { day: 'CN', revenue: 6900000 }
    ];

    const maxRevenue = Math.max(...chartData.map(item => item.revenue));
    
    const formatCurrency = (amount) => {
        return (amount / 1000000).toFixed(1) + 'M';
    };

    return (
        <div className="revenue-chart">
            <div className="chart-info mb-3">
                <div className="d-flex justify-content-between align-items-center">
                    <div>
                        <h6 className="mb-1 text-white">Doanh thu trong {period}</h6>
                        <p className="text-muted mb-0">Đơn vị: VNĐ</p>
                    </div>
                    <div className="text-end">
                        <h5 className="text-success mb-0">
                            {formatCurrency(chartData.reduce((sum, item) => sum + item.revenue, 0))}
                        </h5>
                        <small className="text-muted">Tổng cộng</small>
                    </div>
                </div>
            </div>
            
            <div className="chart-container">
                <div className="chart-bars d-flex align-items-end justify-content-between" style={{height: '200px'}}>
                    {chartData.map((item, index) => (
                        <div key={index} className="chart-bar-container text-center" style={{flex: 1}}>
                            <div 
                                className="chart-bar mx-1" 
                                style={{
                                    height: `${(item.revenue / maxRevenue) * 180}px`,
                                    background: `linear-gradient(45deg, #667eea ${index * 10}%, #764ba2 100%)`,
                                    borderRadius: '4px 4px 0 0',
                                    transition: 'all 0.3s ease',
                                    cursor: 'pointer',
                                    position: 'relative'
                                }}
                                onMouseEnter={(e) => {
                                    e.target.style.transform = 'scaleY(1.05)';
                                    e.target.style.filter = 'brightness(1.1)';
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.transform = 'scaleY(1)';
                                    e.target.style.filter = 'brightness(1)';
                                }}
                                title={`${item.day}: ${formatCurrency(item.revenue)} VNĐ`}
                            >
                                <div 
                                    className="chart-value"
                                    style={{
                                        position: 'absolute',
                                        top: '-25px',
                                        left: '50%',
                                        transform: 'translateX(-50%)',
                                        fontSize: '0.7rem',
                                        color: '#6c757d',
                                        fontWeight: '500',
                                        opacity: 0,
                                        transition: 'opacity 0.3s ease'
                                    }}
                                >
                                    {formatCurrency(item.revenue)}
                                </div>
                            </div>
                            <div className="chart-label mt-2">
                                <small className="text-muted fw-medium">{item.day}</small>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            
            <style jsx>{`
                .chart-bar-container:hover .chart-value {
                    opacity: 1 !important;
                }
                
                .revenue-chart {
                    padding: 20px;
                }
                
                .chart-container {
                    background: #f8f9fa;
                    border-radius: 8px;
                    padding: 20px 15px 15px;
                    border: 1px solid #e9ecef;
                }
                
                .chart-bars {
                    padding-bottom: 10px;
                }
            `}</style>
        </div>
    );
};

export default RevenueChart;
