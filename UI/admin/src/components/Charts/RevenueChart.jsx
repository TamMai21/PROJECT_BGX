import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchRevenueStats } from '../../services/adminService';
import { ButtonGroup, Button } from 'react-bootstrap';

const RevenueChart = ({ ticketsData = [] }) => {
    const [realTickets, setRealTickets] = useState(ticketsData);
    const [timeFrame, setTimeFrame] = useState('WEEK'); // 'WEEK' | 'MONTH'

    useEffect(() => {
        if (Array.isArray(ticketsData) && ticketsData.length > 0) {
            setRealTickets(ticketsData);
        } else {
            fetchRevenueStats().then(res => {
                const list = res?.data || res?.DT || [];
                if (Array.isArray(list)) {
                    setRealTickets(list);
                }
            }).catch(err => console.error('Error in RevenueChart:', err));
        }
    }, [ticketsData]);

    const formatCurrency = (amount) => {
        return Number(amount || 0).toLocaleString('vi-VN') + ' đ';
    };

    // 1. Dữ liệu Theo Tuần (Thứ 2 -> Chủ nhật)
    const weekDaysMap = [
        { key: 1, label: 'Thứ 2', short: 'T2', revenue: 0 },
        { key: 2, label: 'Thứ 3', short: 'T3', revenue: 0 },
        { key: 3, label: 'Thứ 4', short: 'T4', revenue: 0 },
        { key: 4, label: 'Thứ 5', short: 'T5', revenue: 0 },
        { key: 5, label: 'Thứ 6', short: 'T6', revenue: 0 },
        { key: 6, label: 'Thứ 7', short: 'T7', revenue: 0 },
        { key: 0, label: 'Chủ nhật', short: 'CN', revenue: 0 },
    ];

    // 2. Dữ liệu Theo Tháng (6 tháng gần nhất)
    const monthMap = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        monthMap.push({
            year: d.getFullYear(),
            month: d.getMonth(),
            label: `Tháng ${d.getMonth() + 1}`,
            short: `T${d.getMonth() + 1}`,
            revenue: 0
        });
    }

    if (Array.isArray(realTickets) && realTickets.length > 0) {
        const sevenDaysAgo = new Date(Date.now() - 7 * 86400000);

        realTickets.forEach(ticket => {
            const timeVal = ticket.timeOut || ticket.timeIn || ticket.createdAt;
            const price = parseInt(ticket.price || 0, 10);
            if (price > 0 && timeVal) {
                const date = new Date(timeVal);

                // Tuần
                if (date >= sevenDaysAgo) {
                    const dayIndex = date.getDay();
                    const targetDay = weekDaysMap.find(d => d.key === dayIndex);
                    if (targetDay) targetDay.revenue += price;
                }

                // Tháng
                const tYear = date.getFullYear();
                const tMonth = date.getMonth();
                const targetMonth = monthMap.find(m => m.year === tYear && m.month === tMonth);
                if (targetMonth) targetMonth.revenue += price;
            }
        });
    }

    const currentDataset = timeFrame === 'WEEK' ? weekDaysMap : monthMap;
    const totalRevenue = currentDataset.reduce((sum, item) => sum + item.revenue, 0);
    const maxRevenue = Math.max(...currentDataset.map(item => item.revenue)) || 50000;

    return (
        <div className="revenue-chart">
            <div className="chart-info mb-3">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <div>
                        <h6 className="mb-1 text-dark fw-bold d-flex align-items-center gap-2">
                            <span>Biến động dòng tiền ({timeFrame === 'WEEK' ? '7 Ngày trong tuần' : '6 Tháng gần nhất'})</span>
                        </h6>
                        <p className="text-muted small mb-0">Cập nhật tự động từ các lượt xe qua làn & giao dịch thanh toán</p>
                    </div>

                    <div className="d-flex align-items-center gap-3 flex-wrap">
                        {/* Nút chuyển đổi Tuần / Tháng */}
                        <div className="d-inline-flex align-items-center rounded-pill p-1 bg-light border shadow-xs gap-1">
                            <button
                                type="button"
                                className={`btn btn-sm rounded-pill px-3.5 py-1.5 fw-semibold border-0 transition-all ${
                                    timeFrame === 'WEEK' 
                                        ? 'btn-primary shadow-sm text-white' 
                                        : 'btn-light text-secondary bg-transparent'
                                }`}
                                style={{ minWidth: '125px', fontSize: '0.85rem' }}
                                onClick={() => setTimeFrame('WEEK')}
                            >
                                <i className="bi bi-calendar-week me-1.5"></i> Theo tuần
                            </button>
                            <button
                                type="button"
                                className={`btn btn-sm rounded-pill px-3.5 py-1.5 fw-semibold border-0 transition-all ${
                                    timeFrame === 'MONTH' 
                                        ? 'btn-primary shadow-sm text-white' 
                                        : 'btn-light text-secondary bg-transparent'
                                }`}
                                style={{ minWidth: '125px', fontSize: '0.85rem' }}
                                onClick={() => setTimeFrame('MONTH')}
                            >
                                <i className="bi bi-calendar-month me-1.5"></i> Theo tháng
                            </button>
                        </div>

                        <div className="text-end border-start ps-3">
                            <h5 className="text-success fw-bold mb-0">
                                {formatCurrency(totalRevenue)}
                            </h5>
                            <small className="text-muted">Tổng kỳ này</small>
                        </div>

                        <Link to="/admin/revenue" className="btn btn-outline-primary btn-sm rounded-pill px-3 fw-semibold shadow-xs">
                            <i className="bi bi-file-earmark-bar-graph me-1"></i> Báo cáo
                        </Link>
                    </div>
                </div>
            </div>

            <div className="chart-container bg-light rounded-4 p-4 border">
                <div className="chart-bars d-flex align-items-end justify-content-between" style={{ height: '200px' }}>
                    {currentDataset.map((item, index) => {
                        const barHeight = maxRevenue > 0 ? Math.max((item.revenue / maxRevenue) * 150, 16) : 16;
                        const isNonZero = item.revenue > 0;

                        return (
                            <div key={index} className="chart-bar-container text-center flex-grow-1 mx-1 mx-md-2 d-flex flex-column justify-content-end align-items-center h-100">
                                {isNonZero && (
                                    <span className="small text-primary fw-bold mb-1" style={{ fontSize: '0.72rem' }}>
                                        {item.revenue >= 1000 ? `${Math.round(item.revenue / 1000)}k` : item.revenue}
                                    </span>
                                )}
                                <div
                                    className="chart-bar w-100 rounded-3 position-relative"
                                    style={{
                                        height: `${barHeight}px`,
                                        background: isNonZero 
                                            ? 'linear-gradient(180deg, #2563eb 0%, #1d4ed8 100%)' 
                                            : '#e2e8f0',
                                        transition: 'all 0.3s ease',
                                        cursor: 'pointer',
                                        boxShadow: isNonZero ? '0 4px 10px rgba(37, 99, 235, 0.25)' : 'none'
                                    }}
                                    title={`${item.label}: ${formatCurrency(item.revenue)}`}
                                ></div>
                                <div className="chart-label mt-2">
                                    <small className={`fw-semibold ${isNonZero ? 'text-dark' : 'text-secondary'}`}>
                                        {item.short}
                                    </small>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default RevenueChart;
