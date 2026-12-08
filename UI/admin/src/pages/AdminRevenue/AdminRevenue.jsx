import React, { useEffect, useState, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { Container, Row, Col, Card, Form, Button, Table, Badge, Spinner, Pagination } from 'react-bootstrap';
import { fetchRevenueStats } from '../../services/adminService';
import { toast } from 'react-toastify';
import { BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import ExcelJS from 'exceljs';
import './AdminRevenue.css';

const AdminRevenue = () => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filters
    const [quickFilter, setQuickFilter] = useState('all'); // 'today', '7days', '30days', 'all'
    const [vehicleFilter, setVehicleFilter] = useState('ALL');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    // Pagination for Parking Tickets (Table 2)
    const [parkingSearch, setParkingSearch] = useState('');
    const [parkingPage, setParkingPage] = useState(1);
    const [parkingPageSize, setParkingPageSize] = useState(10);

    // Pagination for Package Subscriptions (Table 1)
    const [packagePage, setPackagePage] = useState(1);
    const [packagePageSize, setPackagePageSize] = useState(10);

    const loadData = async () => {
        setLoading(true);
        try {
            const res = await fetchRevenueStats();
            if (res && res.ok && Array.isArray(res.data)) {
                setTransactions(res.data);
            } else if (Array.isArray(res?.data)) {
                setTransactions(res.data);
            } else {
                setTransactions([]);
            }
        } catch (error) {
            console.error('Error fetching revenue statistics:', error);
            toast.error('Không thể nạp dữ liệu báo cáo doanh thu');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // Helper functions to match vehicle types in both English and Vietnamese
    const isMotorbike = (type) => {
        const t = (type || '').trim().toLowerCase();
        return t === 'motorcycle' || t.includes('xe máy') || t.includes('xe may') || t.includes('motor');
    };

    const isCar = (type) => {
        const t = (type || '').trim().toLowerCase();
        return t === 'car' || t.includes('ô tô') || t.includes('o to') || (t.includes('car') && !t.includes('motorcycle'));
    };

    // Filter logic
    const filteredTransactions = useMemo(() => {
        let result = [...transactions];

        const now = new Date();

        if (quickFilter === 'today') {
            const todayStr = now.toISOString().split('T')[0];
            result = result.filter(t => new Date(t.timeOut || t.timeIn).toISOString().split('T')[0] === todayStr);
        } else if (quickFilter === '7days') {
            const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);
            result = result.filter(t => new Date(t.timeOut || t.timeIn) >= sevenDaysAgo);
        } else if (quickFilter === '30days') {
            const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);
            result = result.filter(t => new Date(t.timeOut || t.timeIn) >= thirtyDaysAgo);
        }

        if (startDate) {
            const start = new Date(startDate);
            result = result.filter(t => new Date(t.timeOut || t.timeIn) >= start);
        }
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            result = result.filter(t => new Date(t.timeOut || t.timeIn) <= end);
        }

        if (vehicleFilter !== 'ALL') {
            result = result.filter(t => {
                if (vehicleFilter === 'MOTOR') return isMotorbike(t.vehicleType);
                if (vehicleFilter === 'CAR') return isCar(t.vehicleType);
                return (t.vehicleType || '').toLowerCase().includes(vehicleFilter.toLowerCase());
            });
        }

        return result;
    }, [transactions, quickFilter, vehicleFilter, startDate, endDate]);

    // KPI Metrics calculation
    const metrics = useMemo(() => {
        const totalRevenue = filteredTransactions.reduce((sum, t) => sum + (t.price || 0), 0);
        const totalCount = filteredTransactions.length;
        const motorRevenue = filteredTransactions.filter(t => isMotorbike(t.vehicleType)).reduce((sum, t) => sum + (t.price || 0), 0);
        const carRevenue = filteredTransactions.filter(t => isCar(t.vehicleType)).reduce((sum, t) => sum + (t.price || 0), 0);
        const packageRevenue = filteredTransactions.filter(t => t.id && t.id.startsWith('PKG-')).reduce((sum, t) => sum + (t.price || 0), 0);
        const avgPrice = totalCount > 0 ? Math.round(totalRevenue / totalCount) : 0;

        return { totalRevenue, totalCount, motorRevenue, carRevenue, packageRevenue, avgPrice };
    }, [filteredTransactions]);

    // Chart daily aggregated data (sorted chronologically by YYYY-MM-DD)
    const chartData = useMemo(() => {
        const map = {};
        filteredTransactions.forEach(t => {
            const rawTime = t.timeOut || t.timeIn || t.createdAt;
            if (!rawTime) return;
            const d = new Date(rawTime);
            if (Number.isNaN(d.getTime())) return;

            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            const isoKey = `${yyyy}-${mm}-${dd}`;

            if (!map[isoKey]) {
                map[isoKey] = {
                    isoKey,
                    date: `${dd}-${mm}`,
                    total: 0
                };
            }
            map[isoKey].total += Number(t.price || 0);
        });

        return Object.values(map)
            .sort((a, b) => a.isoKey.localeCompare(b.isoKey))
            .slice(-14)
            .map(item => ({
                date: item.date,
                "Doanh thu": item.total
            }));
    }, [filteredTransactions]);

    const formatVNPlate = (plate) => {
        if (!plate) return '';
        let raw = String(plate).toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (/^[0-9]{2}[A-Z][0-9][0-9]{5}$/.test(raw)) {
            return `${raw.slice(0, 4)}-${raw.slice(4, 7)}.${raw.slice(7)}`;
        }
        if (/^[0-9]{2}[A-Z][0-9]{5}$/.test(raw)) {
            return `${raw.slice(0, 3)}-${raw.slice(3, 6)}.${raw.slice(6)}`;
        }
        return String(plate).toUpperCase().trim();
    };

    const formatCurrency = (val) => {
        return (val || 0).toLocaleString('vi-VN') + ' đ';
    };

    const formatDate = (dateVal) => {
        if (!dateVal) return '-';
        try {
            return new Date(dateVal).toLocaleString('vi-VN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch {
            return String(dateVal);
        }
    };

    const getDuration = (timeIn, timeOut) => {
        if (!timeIn || !timeOut) return '-';
        try {
            const diffMs = Math.max(0, new Date(timeOut) - new Date(timeIn));
            const diffMins = Math.floor(diffMs / 60000);
            const hours = Math.floor(diffMins / 60);
            const mins = diffMins % 60;
            if (hours === 0) return `${mins}m`;
            return `${hours}h ${mins}m`;
        } catch {
            return '-';
        }
    };

    // Export to Styled Excel (.xlsx) using ExcelJS
    const exportToExcel = async () => {
        if (filteredTransactions.length === 0) {
            toast.warning('Không có dữ liệu để xuất Excel');
            return;
        }

        try {
            toast.info('Đang tạo báo cáo Excel chuẩn định dạng...', { autoClose: 2000 });
            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'IUH SmartPark System';
            workbook.lastModifiedBy = 'Admin IUH';
            workbook.created = new Date();
            workbook.modified = new Date();

            const thinBorder = {
                top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
                left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
                bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
                right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
            };

            const rawParkingList = filteredTransactions.filter(t => !t.id.startsWith('PKG-'));
            const packageList = filteredTransactions.filter(t => t.id.startsWith('PKG-'));

            // ==========================================
            // SHEET 1: BÁO CÁO TỔNG HỢP & VÉ LƯỢT
            // ==========================================
            const ws1 = workbook.addWorksheet('1. Thống Kê & Vé Lượt', {
                views: [{ showGridLines: true }]
            });

            // Tiêu đề đơn vị & hệ thống
            ws1.mergeCells('A1:L1');
            ws1.getCell('A1').value = 'TRƯỜNG ĐẠI HỌC CÔNG NGHIỆP TP. HỒ CHÍ MINH (IUH)';
            ws1.getCell('A1').font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF003366' } };

            ws1.mergeCells('A2:L2');
            ws1.getCell('A2').value = 'HỆ THỐNG QUẢN LÝ BÃI ĐỖ XE THÔNG MINH - SMARTPARK IUH';
            ws1.getCell('A2').font = { name: 'Calibri', size: 11, italic: true, color: { argb: 'FF475569' } };

            // Tên báo cáo chính
            ws1.mergeCells('A4:L4');
            const titleCell1 = ws1.getCell('A4');
            titleCell1.value = 'BÁO CÁO THỐNG KÊ DOANH THU & CHI TIẾT LƯỢT XE GỬI';
            titleCell1.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
            titleCell1.alignment = { horizontal: 'center', vertical: 'middle' };
            titleCell1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0D6EFD' } };
            ws1.getRow(4).height = 32;

            // Ngày xuất và người xuất
            ws1.mergeCells('A5:L5');
            ws1.getCell('A5').value = `Thời gian lập: ${new Date().toLocaleString('vi-VN')} | Đơn vị: Ban Quản Lý Bãi Xe Thông Minh IUH`;
            ws1.getCell('A5').font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF64748B' } };
            ws1.getCell('A5').alignment = { horizontal: 'center' };

            // Khối KPI Summary (Row 7 - 9)
            ws1.mergeCells('A7:L7');
            ws1.getCell('A7').value = 'I. TỔNG HỢP CHỈ SỐ DOANH THU & HOẠT ĐỘNG';
            ws1.getCell('A7').font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF0D6EFD' } };

            const kpiItems = [
                ['Tổng Doanh Thu Toàn Bộ', metrics.totalRevenue, 'Doanh thu thực tế theo bộ lọc'],
                ['Doanh Thu Gói Cước Thành Viên', metrics.packageRevenue, 'Doanh thu từ đăng ký & gia hạn gói'],
                ['Doanh Thu Lượt Gửi Xe Máy', metrics.motorRevenue, 'Tổng thu vé lượt xe máy'],
                ['Doanh Thu Lượt Gửi Ô Tô', metrics.carRevenue, 'Tổng thu vé lượt ô tô'],
                ['Tổng Số Lượt Giao Dịch', metrics.totalCount, 'Lượt giao dịch thành công']
            ];

            let curRow = 9;
            kpiItems.forEach((item, idx) => {
                ws1.mergeCells(`B${curRow}:D${curRow}`);
                ws1.mergeCells(`E${curRow}:G${curRow}`);
                ws1.mergeCells(`H${curRow}:K${curRow}`);

                const c1 = ws1.getCell(`B${curRow}`);
                const c2 = ws1.getCell(`E${curRow}`);
                const c3 = ws1.getCell(`H${curRow}`);

                c1.value = item[0];
                c1.font = { name: 'Calibri', size: 10.5, bold: idx === 0 };
                c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx === 0 ? 'FFE0E7FF' : 'FFF8FAFC' } };
                c1.border = thinBorder;

                c2.value = item[1];
                if (typeof item[1] === 'number' && idx < 4) {
                    c2.numFmt = '#,##0" đ"';
                }
                c2.font = { name: 'Calibri', size: 11, bold: true, color: { argb: idx === 0 ? 'FF0D6EFD' : 'FF0F172A' } };
                c2.alignment = { horizontal: 'right' };
                c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx === 0 ? 'FFE0E7FF' : 'FFF8FAFC' } };
                c2.border = thinBorder;

                c3.value = item[2];
                c3.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF64748B' } };
                c3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx === 0 ? 'FFE0E7FF' : 'FFF8FAFC' } };
                c3.border = thinBorder;

                curRow++;
            });

            // Tiêu đề bảng vé lượt
            curRow += 2;
            ws1.mergeCells(`A${curRow}:L${curRow}`);
            ws1.getCell(`A${curRow}`).value = `II. DANH SÁCH CHI TIẾT LƯỢT XE & THANH TOÁN VÉ LƯỢT (${rawParkingList.length} lượt)`;
            ws1.getCell(`A${curRow}`).font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF0D6EFD' } };

            curRow++;
            const t2Headers = [
                'STT', 'Mã Giao Dịch', 'Mã Người Dùng', 'Biển Số Xe', 'Loại Xe', 
                'Khu Bãi Đỗ', 'Thời Gian Vào', 'Thời Gian Ra', 'Thời Lượng Gửi', 
                'Giá Vé (VNĐ)', 'Phương Thức Thanh Toán', 'Trạng Thái'
            ];

            const headerRow2 = ws1.getRow(curRow);
            headerRow2.values = t2Headers;
            headerRow2.height = 26;
            headerRow2.eachCell((cell) => {
                cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0D6EFD' } };
                cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                cell.border = thinBorder;
            });

            const dataStartRow2 = curRow + 1;
            rawParkingList.forEach((item, idx) => {
                curRow++;
                const pLot = item.parkingLotName && item.parkingLotName !== 'Unknown' && item.parkingLotName !== 'null'
                    ? (item.parkingLotName.startsWith('Khu') || item.parkingLotName.startsWith('Bãi') ? item.parkingLotName : `Khu ${item.parkingLotName}`)
                    : 'Bãi xe khuôn viên IUH';
                const plate = formatVNPlate(item.licensePlate);
                const vehicleTypeDisplay = isMotorbike(item.vehicleType) ? 'Xe máy' : (isCar(item.vehicleType) ? 'Ô tô' : (item.vehicleType || 'Xe máy'));
                const duration = getDuration(item.timeIn, item.timeOut);

                const row = ws1.getRow(curRow);
                row.values = [
                    idx + 1,
                    item.id || `TXN-${idx + 1}`,
                    item.userCode || 'Khách vãng lai',
                    plate,
                    vehicleTypeDisplay,
                    pLot,
                    formatDate(item.timeIn),
                    formatDate(item.timeOut),
                    duration,
                    item.price || 0,
                    item.paymentMethod || 'Ví điện tử SmartPark',
                    item.status || 'Đã thanh toán'
                ];
                row.height = 22;

                const isEven = idx % 2 === 0;
                const rowBg = isEven ? 'FFFFFFFF' : 'FFF8FAFC';

                row.eachCell((cell, colNumber) => {
                    cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1E293B' } };
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBg } };
                    cell.border = thinBorder;

                    if ([1, 2, 3, 5, 7, 8, 9, 12].includes(colNumber)) {
                        cell.alignment = { horizontal: 'center', vertical: 'middle' };
                    } else if (colNumber === 4) {
                        cell.alignment = { horizontal: 'center', vertical: 'middle' };
                        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
                    } else if (colNumber === 6 || colNumber === 11) {
                        cell.alignment = { horizontal: 'left', vertical: 'middle' };
                    } else if (colNumber === 10) {
                        cell.alignment = { horizontal: 'right', vertical: 'middle' };
                        cell.numFmt = '#,##0" đ"';
                        cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF15803D' } };
                    }
                });
            });

            // Dòng tổng cộng cho bảng vé lượt
            curRow++;
            ws1.mergeCells(`A${curRow}:I${curRow}`);
            const totalCell2 = ws1.getCell(`A${curRow}`);
            totalCell2.value = 'TỔNG CỘNG DOANH THU VÉ LƯỢT:';
            totalCell2.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
            totalCell2.alignment = { horizontal: 'right', vertical: 'middle' };

            const totalValCell2 = ws1.getCell(`J${curRow}`);
            totalValCell2.value = rawParkingList.length > 0 
                ? { formula: `SUM(J${dataStartRow2}:J${curRow - 1})` } 
                : 0;
            totalValCell2.numFmt = '#,##0" đ"';
            totalValCell2.font = { name: 'Calibri', size: 11.5, bold: true, color: { argb: 'FF0D6EFD' } };
            totalValCell2.alignment = { horizontal: 'right', vertical: 'middle' };

            for (let c = 1; c <= 12; c++) {
                const cell = ws1.getRow(curRow).getCell(c);
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
                cell.border = thinBorder;
            }
            ws1.getRow(curRow).height = 25;

            // Chữ ký xác nhận cuối bảng 1
            curRow += 3;
            ws1.getCell(`B${curRow}`).value = 'Người Lập Báo Cáo';
            ws1.getCell(`F${curRow}`).value = 'Trưởng Ban Quản Lý Bãi Xe';
            ws1.getCell(`K${curRow}`).value = 'Phòng Kế Hoạch - Tài Chính';

            [`B${curRow}`, `F${curRow}`, `K${curRow}`].forEach(cellRef => {
                const cell = ws1.getCell(cellRef);
                cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF1E293B' } };
                cell.alignment = { horizontal: 'center' };
            });

            curRow++;
            ws1.getCell(`B${curRow}`).value = '(Ký, ghi rõ họ tên)';
            ws1.getCell(`F${curRow}`).value = '(Ký, ghi rõ họ tên)';
            ws1.getCell(`K${curRow}`).value = '(Ký, đóng dấu)';

            [`B${curRow}`, `F${curRow}`, `K${curRow}`].forEach(cellRef => {
                const cell = ws1.getCell(cellRef);
                cell.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF64748B' } };
                cell.alignment = { horizontal: 'center' };
            });

            const colWidths1 = [6, 16, 18, 16, 12, 28, 18, 18, 15, 16, 24, 16];
            colWidths1.forEach((w, i) => {
                ws1.getColumn(i + 1).width = w;
            });

            // ==========================================
            // SHEET 2: BÁO CÁO DOANH THU GÓI THÀNH VIÊN
            // ==========================================
            const ws2 = workbook.addWorksheet('2. Gói Thành Viên', {
                views: [{ showGridLines: true }]
            });

            ws2.mergeCells('A1:J1');
            ws2.getCell('A1').value = 'TRƯỜNG ĐẠI HỌC CÔNG NGHIỆP TP. HỒ CHÍ MINH (IUH)';
            ws2.getCell('A1').font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF003366' } };

            ws2.mergeCells('A2:J2');
            ws2.getCell('A2').value = 'HỆ THỐNG QUẢN LÝ BÃI ĐỖ XE THÔNG MINH - SMARTPARK IUH';
            ws2.getCell('A2').font = { name: 'Calibri', size: 11, italic: true, color: { argb: 'FF475569' } };

            ws2.mergeCells('A4:J4');
            const titleCell2 = ws2.getCell('A4');
            titleCell2.value = 'BÁO CÁO DOANH THU ĐĂNG KÝ & GIA HẠN GÓI THÀNH VIÊN';
            titleCell2.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
            titleCell2.alignment = { horizontal: 'center', vertical: 'middle' };
            titleCell2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF198754' } };
            ws2.getRow(4).height = 32;

            ws2.mergeCells('A5:J5');
            ws2.getCell('A5').value = `Thời gian lập: ${new Date().toLocaleString('vi-VN')} | Tổng số gói cước: ${packageList.length}`;
            ws2.getCell('A5').font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF64748B' } };
            ws2.getCell('A5').alignment = { horizontal: 'center' };

            let curRowPkg = 7;
            const t1Headers = [
                'STT', 'Mã Đơn Gói', 'Mã Người Dùng', 'Tên Gói Dịch Vụ', 
                'Loại Gói', 'Phạm Vi Sử Dụng', 'Thời Gian Đăng Ký', 
                'Giá Gói (VNĐ)', 'Phương Thức Thanh Toán', 'Trạng Thái Gói'
            ];

            const headerRowPkg = ws2.getRow(curRowPkg);
            headerRowPkg.values = t1Headers;
            headerRowPkg.height = 26;
            headerRowPkg.eachCell((cell) => {
                cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF198754' } };
                cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                cell.border = thinBorder;
            });

            const dataStartRowPkg = curRowPkg + 1;
            packageList.forEach((item, idx) => {
                curRowPkg++;
                const row = ws2.getRow(curRowPkg);
                row.values = [
                    idx + 1,
                    item.id,
                    item.userCode,
                    item.parkingLotName || 'Gói đỗ xe thành viên',
                    item.vehicleType,
                    item.licensePlate === 'Thành viên gói' ? 'Toàn trường' : item.licensePlate,
                    formatDate(item.timeIn),
                    item.price || 0,
                    item.paymentMethod || 'Ví IUH Parking Pay',
                    item.status || 'Đang hiệu lực'
                ];
                row.height = 22;

                const isEven = idx % 2 === 0;
                const rowBg = isEven ? 'FFFFFFFF' : 'FFF8FAFC';

                row.eachCell((cell, colNumber) => {
                    cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1E293B' } };
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBg } };
                    cell.border = thinBorder;

                    if ([1, 2, 3, 5, 6, 7, 10].includes(colNumber)) {
                        cell.alignment = { horizontal: 'center', vertical: 'middle' };
                    } else if (colNumber === 4 || colNumber === 9) {
                        cell.alignment = { horizontal: 'left', vertical: 'middle' };
                    } else if (colNumber === 8) {
                        cell.alignment = { horizontal: 'right', vertical: 'middle' };
                        cell.numFmt = '#,##0" đ"';
                        cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF198754' } };
                    }
                });
            });

            // Tổng cộng gói
            curRowPkg++;
            ws2.mergeCells(`A${curRowPkg}:G${curRowPkg}`);
            const totalCellPkg = ws2.getCell(`A${curRowPkg}`);
            totalCellPkg.value = 'TỔNG CỘNG DOANH THU GÓI THÀNH VIÊN:';
            totalCellPkg.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
            totalCellPkg.alignment = { horizontal: 'right', vertical: 'middle' };

            const totalValCellPkg = ws2.getCell(`H${curRowPkg}`);
            totalValCellPkg.value = packageList.length > 0 
                ? { formula: `SUM(H${dataStartRowPkg}:H${curRowPkg - 1})` }
                : 0;
            totalValCellPkg.numFmt = '#,##0" đ"';
            totalValCellPkg.font = { name: 'Calibri', size: 11.5, bold: true, color: { argb: 'FF198754' } };
            totalValCellPkg.alignment = { horizontal: 'right', vertical: 'middle' };

            for (let c = 1; c <= 10; c++) {
                const cell = ws2.getRow(curRowPkg).getCell(c);
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1E7DD' } };
                cell.border = thinBorder;
            }
            ws2.getRow(curRowPkg).height = 25;

            // Chữ ký cuối bảng gói
            curRowPkg += 3;
            ws2.getCell(`B${curRowPkg}`).value = 'Người Lập Báo Cáo';
            ws2.getCell(`E${curRowPkg}`).value = 'Trưởng Ban Quản Lý Bãi Xe';
            ws2.getCell(`I${curRowPkg}`).value = 'Phòng Kế Hoạch - Tài Chính';

            [`B${curRowPkg}`, `E${curRowPkg}`, `I${curRowPkg}`].forEach(cellRef => {
                const cell = ws2.getCell(cellRef);
                cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF1E293B' } };
                cell.alignment = { horizontal: 'center' };
            });

            curRowPkg++;
            ws2.getCell(`B${curRowPkg}`).value = '(Ký, ghi rõ họ tên)';
            ws2.getCell(`E${curRowPkg}`).value = '(Ký, ghi rõ họ tên)';
            ws2.getCell(`I${curRowPkg}`).value = '(Ký, đóng dấu)';

            [`B${curRowPkg}`, `E${curRowPkg}`, `I${curRowPkg}`].forEach(cellRef => {
                const cell = ws2.getCell(cellRef);
                cell.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF64748B' } };
                cell.alignment = { horizontal: 'center' };
            });

            const colWidths2 = [6, 16, 18, 25, 18, 18, 18, 16, 22, 16];
            colWidths2.forEach((w, i) => {
                ws2.getColumn(i + 1).width = w;
            });

            // Ghi file và trigger tải xuống
            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `Bao_Cao_Doanh_Thu_SmartPark_${new Date().toISOString().split('T')[0]}.xlsx`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            toast.success('Đã xuất file Excel (.xlsx) chuẩn định dạng thành công!');
        } catch (err) {
            console.error('Lỗi khi xuất file Excel:', err);
            toast.error('Có lỗi xảy ra khi tạo tệp Excel: ' + (err.message || 'Lỗi xử lý'));
        }
    };

    // Export PDF Report (Triggers print view styled as document)
    const exportToPDF = () => {
        window.print();
    };

    return (
        <div className="admin-revenue-page">
            <Helmet>
                <title>Thống kê doanh thu vé xe</title>
            </Helmet>

            <Container fluid className="py-4 px-4 no-print-padding">
                {/* Header */}
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                    <div>
                        <h3 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                            <i className="bi bi-graph-up-arrow text-primary fs-3"></i>
                            Báo Cáo & Thống Kê Doanh Thu Vé Gửi Xe
                        </h3>
                        <p className="text-secondary mb-0">Theo dõi doanh thu thực tế, xuất báo cáo PDF & Excel định kỳ</p>
                    </div>

                    <div className="d-flex gap-2 no-print">
                        <Button 
                            variant="outline-success" 
                            className="rounded-3 px-3 py-2 fw-semibold d-flex align-items-center gap-2 shadow-xs"
                            onClick={exportToExcel}
                        >
                            <i className="bi bi-file-earmark-excel-fill fs-5"></i>
                            <span>Xuất Excel (.xlsx)</span>
                        </Button>
                        <Button 
                            variant="primary" 
                            className="rounded-3 px-3 py-2 fw-bold d-flex align-items-center gap-2 shadow-sm"
                            onClick={exportToPDF}
                        >
                            <i className="bi bi-printer-fill fs-5"></i>
                            <span>Xuất PDF / In báo cáo</span>
                        </Button>
                    </div>
                </div>

                {/* Printable Header for PDF */}
                <div className="print-only-header text-center mb-4 pb-3 border-bottom">
                    <h2 className="fw-bold text-primary mb-1">HỆ THỐNG QUẢN LÝ BÃI GIỮ XE IUH PARKING</h2>
                    <h4 className="fw-semibold text-dark mb-2">BÁO CÁO CHI TIẾT DOANH THU VÉ GỬI XE</h4>
                    <p className="text-muted small">Thời gian lập báo cáo: {new Date().toLocaleString('vi-VN')}</p>
                </div>


                {/* Metric KPI Cards */}
                <Row className="g-3 mb-4 row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-xl-5">
                    <Col>
                        <Card className="border-0 shadow-sm rounded-4 p-3 bg-white metric-card primary-accent h-100">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold">Tổng doanh thu</span>
                                    <h5 className="fw-bold text-primary mb-0 mt-1">{formatCurrency(metrics.totalRevenue)}</h5>
                                </div>
                                <div className="metric-icon rounded-circle bg-primary bg-opacity-10 text-primary p-2 px-3">
                                    <i className="bi bi-wallet2 fs-4"></i>
                                </div>
                            </div>
                        </Card>
                    </Col>
                    <Col>
                        <Card className="border-0 shadow-sm rounded-4 p-3 bg-white metric-card warning-accent h-100">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold">Doanh thu Xe máy</span>
                                    <h5 className="fw-bold text-warning mb-0 mt-1">{formatCurrency(metrics.motorRevenue)}</h5>
                                </div>
                                <div className="metric-icon rounded-circle bg-warning bg-opacity-10 text-warning p-2 px-3">
                                    <i className="bi bi-bicycle fs-4"></i>
                                </div>
                            </div>
                        </Card>
                    </Col>
                    <Col>
                        <Card className="border-0 shadow-sm rounded-4 p-3 bg-white metric-card info-accent h-100">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold">Doanh thu Ô tô</span>
                                    <h5 className="fw-bold text-info mb-0 mt-1">{formatCurrency(metrics.carRevenue)}</h5>
                                </div>
                                <div className="metric-icon rounded-circle bg-info bg-opacity-10 text-info p-2 px-3">
                                    <i className="bi bi-car-front-fill fs-4"></i>
                                </div>
                            </div>
                        </Card>
                    </Col>
                    <Col>
                        <Card className="border-0 shadow-sm rounded-4 p-3 bg-white metric-card success-accent h-100">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold">Doanh thu Gói thành viên</span>
                                    <h5 className="fw-bold text-success mb-0 mt-1">{formatCurrency(metrics.packageRevenue)}</h5>
                                </div>
                                <div className="metric-icon rounded-circle bg-success bg-opacity-10 text-success p-2 px-3">
                                    <i className="bi bi-card-checklist fs-4"></i>
                                </div>
                            </div>
                        </Card>
                    </Col>
                    <Col>
                        <Card className="border-0 shadow-sm rounded-4 p-3 bg-white metric-card dark-accent h-100">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold">Lượt gửi xe & Gói</span>
                                    <h5 className="fw-bold text-dark mb-0 mt-1">{metrics.totalCount} lượt</h5>
                                </div>
                                <div className="metric-icon rounded-circle bg-secondary bg-opacity-10 text-dark p-2 px-3">
                                    <i className="bi bi-check-circle-fill fs-4"></i>
                                </div>
                            </div>
                        </Card>
                    </Col>
                </Row>

                {/* Filter Controls Bar */}
                <Card className="border-0 shadow-sm rounded-4 mb-4 p-3 no-print bg-white">
                    <Row className="g-3 align-items-center">
                        <Col lg={4}>
                            <div className="d-flex gap-1">
                                <Button 
                                    variant={quickFilter === 'today' ? 'primary' : 'light'} 
                                    size="sm" 
                                    className="rounded-pill px-3 fw-semibold border"
                                    onClick={() => setQuickFilter('today')}
                                >
                                    Hôm nay
                                </Button>
                                <Button 
                                    variant={quickFilter === '7days' ? 'primary' : 'light'} 
                                    size="sm" 
                                    className="rounded-pill px-3 fw-semibold border"
                                    onClick={() => setQuickFilter('7days')}
                                >
                                    7 Ngày qua
                                </Button>
                                <Button 
                                    variant={quickFilter === '30days' ? 'primary' : 'light'} 
                                    size="sm" 
                                    className="rounded-pill px-3 fw-semibold border"
                                    onClick={() => setQuickFilter('30days')}
                                >
                                    30 Ngày qua
                                </Button>
                                <Button 
                                    variant={quickFilter === 'all' ? 'primary' : 'light'} 
                                    size="sm" 
                                    className="rounded-pill px-3 fw-semibold border"
                                    onClick={() => setQuickFilter('all')}
                                >
                                    Tất cả
                                </Button>
                            </div>
                        </Col>

                        <Col lg={3}>
                            <div className="d-flex align-items-center gap-2">
                                <Form.Control 
                                    type="date" 
                                    size="sm" 
                                    value={startDate} 
                                    onChange={(e) => setStartDate(e.target.value)}
                                    title="Từ ngày"
                                />
                                <span className="text-muted">-</span>
                                <Form.Control 
                                    type="date" 
                                    size="sm" 
                                    value={endDate} 
                                    onChange={(e) => setEndDate(e.target.value)}
                                    title="Đến ngày"
                                />
                            </div>
                        </Col>

                        <Col lg={3}>
                            <Form.Select 
                                size="sm" 
                                value={vehicleFilter} 
                                onChange={(e) => setVehicleFilter(e.target.value)}
                                className="fw-medium text-dark"
                            >
                                <option value="ALL">Tất cả loại xe</option>
                                <option value="MOTOR">Xe máy (Motorcycle)</option>
                                <option value="CAR">Ô tô (Car)</option>
                                <option value="BICYCLE">Xe đạp / Điện</option>
                            </Form.Select>
                        </Col>

                        <Col lg={2} className="text-end">
                            <Button 
                                variant="light" 
                                size="sm" 
                                className="border rounded-3 fw-semibold text-secondary w-100"
                                onClick={() => { setQuickFilter('30days'); setVehicleFilter('ALL'); setStartDate(''); setEndDate(''); }}
                            >
                                <i className="bi bi-arrow-counterclockwise me-1"></i> Xóa lọc
                            </Button>
                        </Col>
                    </Row>
                </Card>

                {/* Revenue Chart Section */}
                <Card className="border-0 shadow-sm rounded-4 mb-4 p-4 bg-white">
                    <h5 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
                        <i className="bi bi-bar-chart-line-fill text-primary"></i>
                        Biểu Đồ Doanh Thu Theo Ngày
                    </h5>
                    {chartData.length > 0 ? (
                        <div style={{ width: '100%', height: 260 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} />
                                    <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} tickFormatter={(val) => `${val / 1000}k`} />
                                    <RechartsTooltip formatter={(value) => [formatCurrency(value), "Doanh thu"]} />
                                    <Bar dataKey="Doanh thu" fill="#0d6efd" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="text-center py-5 text-muted">Chưa có dữ liệu doanh thu trong khoảng thời gian này</div>
                    )}
                </Card>

                {/* Revenue Detailed Transactions Tables */}
                {(() => {
                    const rawParkingList = filteredTransactions.filter(t => !t.id.startsWith('PKG-'));
                    const packageList = filteredTransactions.filter(t => t.id.startsWith('PKG-'));

                    // Search in parking list
                    const parkingList = rawParkingList.filter(t => {
                        if (!parkingSearch.trim()) return true;
                        const q = parkingSearch.toLowerCase().trim();
                        return (t.id || '').toLowerCase().includes(q) ||
                            (t.licensePlate || '').toLowerCase().includes(q) ||
                            (t.userCode || '').toLowerCase().includes(q) ||
                            (t.parkingLotName || '').toLowerCase().includes(q);
                    });

                    const totalParkingPages = Math.ceil(parkingList.length / parkingPageSize) || 1;
                    const paginatedParking = parkingList.slice((parkingPage - 1) * parkingPageSize, parkingPage * parkingPageSize);

                    const totalPackagePages = Math.ceil(packageList.length / packagePageSize) || 1;
                    const paginatedPackage = packageList.slice((packagePage - 1) * packagePageSize, packagePage * packagePageSize);

                    return (
                        <>
                            {/* Table 1: Package Subscriptions (ON TOP) */}
                            <Card className="border-0 shadow-sm rounded-4 p-4 bg-white mb-4">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                                        <i className="bi bi-card-checklist text-success"></i>
                                        1. Chi Tiết Doanh Thu Đăng Ký & Gia Hạn Gói Thành Viên ({packageList.length})
                                    </h5>
                                </div>

                                {loading ? (
                                    <div className="text-center py-4">
                                        <Spinner animation="border" variant="success" size="sm" />
                                        <span className="ms-2 text-muted">Đang tải gói thành viên...</span>
                                    </div>
                                ) : packageList.length > 0 ? (
                                    <>
                                        <div className="table-responsive rounded-3 border bg-white" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                                            <Table hover className="align-middle mb-0 small">
                                                <thead className="bg-light sticky-top shadow-xs" style={{ zIndex: 2 }}>
                                                    <tr className="text-muted fw-semibold border-bottom">
                                                        <th className="py-2.5 px-3 text-center" style={{ width: '50px' }}>STT</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Mã Đơn Gói</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Mã Người Dùng</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Tên Gói Dịch Vụ</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Loại Gói</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Phạm Vi Sử Dụng</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Thời Gian Đăng Ký</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Giá Gói</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Phương Thức</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Trạng Thái Gói</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {paginatedPackage.map((item, index) => (
                                                        <tr key={`pkg-txn-${item.id || index}`} className="border-bottom">
                                                            <td className="text-center text-muted fw-semibold">
                                                                {(packagePage - 1) * packagePageSize + index + 1}
                                                            </td>
                                                            <td><span className="fw-bold font-monospace text-success">{item.id}</span></td>
                                                            <td><span className="fw-medium font-monospace">{item.userCode}</span></td>
                                                            <td>
                                                                <span className="badge bg-success-subtle text-success fw-bold px-2 py-1">
                                                                    {item.parkingLotName || 'Gói đỗ xe thành viên'}
                                                                </span>
                                                            </td>
                                                            <td><span className="fw-semibold text-dark">{item.vehicleType}</span></td>
                                                            <td><span className="badge bg-info-subtle text-info border border-info-subtle px-2 py-1">{item.licensePlate === 'Thành viên gói' ? 'Toàn trường' : item.licensePlate}</span></td>
                                                            <td className="small text-muted text-nowrap">{formatDate(item.timeIn)}</td>
                                                            <td><span className="fw-bold text-success text-nowrap fs-7">{formatCurrency(item.price)}</span></td>
                                                            <td className="small text-muted text-nowrap">{item.paymentMethod}</td>
                                                            <td>
                                                                <Badge bg={item.status === 'Đã hủy' ? 'danger-subtle' : 'success-subtle'} className={`${item.status === 'Đã hủy' ? 'text-danger border-danger-subtle' : 'text-success border-success-subtle'} border px-2 py-1`}>
                                                                    {item.status}
                                                                </Badge>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </div>

                                        {totalPackagePages > 1 && (
                                            <div className="d-flex justify-content-between align-items-center mt-3 pt-2 flex-wrap gap-2 no-print">
                                                <div className="small text-muted">
                                                    Đang xem <span className="fw-bold text-dark">{(packagePage - 1) * packagePageSize + 1} - {Math.min(packagePage * packagePageSize, packageList.length)}</span> trong tổng số <span className="fw-bold text-dark">{packageList.length}</span> gói
                                                </div>
                                                <Pagination size="sm" className="mb-0 shadow-xs">
                                                    <Pagination.First disabled={packagePage === 1} onClick={() => setPackagePage(1)} />
                                                    <Pagination.Prev disabled={packagePage === 1} onClick={() => setPackagePage(p => Math.max(1, p - 1))} />
                                                    {[...Array(totalPackagePages)].map((_, i) => (
                                                        <Pagination.Item key={i + 1} active={i + 1 === packagePage} onClick={() => setPackagePage(i + 1)}>
                                                            {i + 1}
                                                        </Pagination.Item>
                                                    ))}
                                                    <Pagination.Next disabled={packagePage === totalPackagePages} onClick={() => setPackagePage(p => Math.min(totalPackagePages, p + 1))} />
                                                    <Pagination.Last disabled={packagePage === totalPackagePages} onClick={() => setPackagePage(totalPackagePages)} />
                                                </Pagination>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <div className="text-center py-4 text-muted small">Chưa có giao dịch mua gói đỗ xe nào</div>
                                )}
                            </Card>

                            {/* Table 2: Parking Tickets */}
                            <Card className="border-0 shadow-sm rounded-4 p-4 bg-white">
                                <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                                    <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                                        <i className="bi bi-p-square-fill text-primary"></i>
                                        2. Chi Tiết Lượt Xe & Thanh Toán Theo Lượt ({parkingList.length})
                                    </h5>

                                    <div className="d-flex align-items-center gap-2 no-print">
                                        <div className="position-relative" style={{ width: '260px' }}>
                                            <i className="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-2.5 text-secondary small"></i>
                                            <Form.Control
                                                type="text"
                                                size="sm"
                                                placeholder="Tìm biển số, mã GD, mã SV/GV..."
                                                value={parkingSearch}
                                                onChange={(e) => {
                                                    setParkingSearch(e.target.value);
                                                    setParkingPage(1);
                                                }}
                                                className="ps-4 rounded-3 border-light-subtle shadow-xs"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {loading ? (
                                    <div className="text-center py-4">
                                        <Spinner animation="border" variant="primary" size="sm" />
                                        <span className="ms-2 text-muted">Đang tải lượt xe...</span>
                                    </div>
                                ) : parkingList.length > 0 ? (
                                    <>
                                        <div className="table-responsive rounded-3 border bg-white" style={{ maxHeight: '440px', overflowY: 'auto' }}>
                                            <Table hover className="align-middle mb-0 small">
                                                <thead className="bg-light sticky-top shadow-xs" style={{ zIndex: 2 }}>
                                                    <tr className="text-muted fw-semibold border-bottom">
                                                        <th className="py-2.5 px-3 text-center" style={{ width: '50px' }}>STT</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Mã Giao Dịch</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Mã Người Dùng</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Biển Số Xe</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Loại Xe</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Khu Bãi Đỗ</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Thời Gian Vào</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Thời Gian Ra</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Giá Vé</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Phương Thức</th>
                                                        <th className="py-2.5 px-3 text-nowrap">Trạng Thái</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {paginatedParking.map((item, index) => {
                                                        const pLot = item.parkingLotName && item.parkingLotName !== 'Unknown' && item.parkingLotName !== 'null'
                                                            ? (item.parkingLotName.startsWith('Khu') || item.parkingLotName.startsWith('Bãi') ? item.parkingLotName : `Khu ${item.parkingLotName}`)
                                                            : 'Bãi xe khuôn viên IUH';
                                                        const plate = formatVNPlate(item.licensePlate);

                                                        return (
                                                            <tr key={`p-txn-${item.id || index}`} className="border-bottom">
                                                                <td className="text-center text-muted fw-semibold">
                                                                    {(parkingPage - 1) * parkingPageSize + index + 1}
                                                                </td>
                                                                <td><span className="fw-bold font-monospace text-primary">{item.id}</span></td>
                                                                <td><span className="fw-medium font-monospace text-dark">{item.userCode}</span></td>
                                                                <td>
                                                                    <span className="badge bg-light text-dark font-monospace border px-2.5 py-1.5 fs-7 fw-bold shadow-xs">
                                                                        {plate}
                                                                    </span>
                                                                </td>
                                                                <td>
                                                                    <Badge bg={isMotorbike(item.vehicleType) ? 'warning-subtle' : 'info-subtle'} className={isMotorbike(item.vehicleType) ? 'text-warning' : 'text-info'}>
                                                                        <i className={`bi ${isMotorbike(item.vehicleType) ? 'bi-bicycle' : 'bi-car-front-fill'} me-1`}></i>
                                                                        {isMotorbike(item.vehicleType) ? 'Xe máy' : (isCar(item.vehicleType) ? 'Ô tô' : item.vehicleType)}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <span className="badge bg-light text-primary border px-2 py-1 text-nowrap">
                                                                        <i className="bi bi-geo-alt me-1"></i>{pLot}
                                                                    </span>
                                                                </td>
                                                                <td className="small text-muted text-nowrap">{formatDate(item.timeIn)}</td>
                                                                <td className="small text-muted text-nowrap">{formatDate(item.timeOut)}</td>
                                                                <td>
                                                                    <span className="fw-bold text-success text-nowrap fs-7">
                                                                        {formatCurrency(item.price)}
                                                                    </span>
                                                                </td>
                                                                <td className="small text-muted text-nowrap">{item.paymentMethod}</td>
                                                                <td>
                                                                    <Badge bg="success-subtle" className="text-success border border-success-subtle px-2 py-1 text-nowrap">
                                                                        <i className="bi bi-check-circle-fill me-1"></i>{item.status}
                                                                    </Badge>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </Table>
                                        </div>

                                        {/* Pagination Controls */}
                                        <div className="d-flex justify-content-between align-items-center mt-3 pt-2 flex-wrap gap-2 no-print">
                                            <div className="small text-muted">
                                                Đang xem <span className="fw-bold text-dark">{(parkingPage - 1) * parkingPageSize + 1} - {Math.min(parkingPage * parkingPageSize, parkingList.length)}</span> trong tổng số <span className="fw-bold text-dark">{parkingList.length}</span> lượt xe
                                            </div>
                                            <div className="d-flex align-items-center gap-3">
                                                <div className="d-flex align-items-center gap-1.5 small text-muted">
                                                    <span>Dòng/trang:</span>
                                                    <Form.Select 
                                                        size="sm" 
                                                        value={parkingPageSize} 
                                                        onChange={(e) => {
                                                            setParkingPageSize(Number(e.target.value));
                                                            setParkingPage(1);
                                                        }}
                                                        className="py-0 px-2 rounded-2 border-secondary-subtle"
                                                        style={{ width: '68px', height: '30px' }}
                                                    >
                                                        <option value={10}>10</option>
                                                        <option value={20}>20</option>
                                                        <option value={50}>50</option>
                                                    </Form.Select>
                                                </div>

                                                {totalParkingPages > 1 && (
                                                    <Pagination size="sm" className="mb-0 shadow-xs">
                                                        <Pagination.First 
                                                            disabled={parkingPage === 1} 
                                                            onClick={() => setParkingPage(1)} 
                                                        />
                                                        <Pagination.Prev 
                                                            disabled={parkingPage === 1} 
                                                            onClick={() => setParkingPage(prev => Math.max(1, prev - 1))} 
                                                        />
                                                        {[...Array(totalParkingPages)].map((_, idx) => {
                                                            const pageNum = idx + 1;
                                                            if (pageNum === 1 || pageNum === totalParkingPages || (pageNum >= parkingPage - 1 && pageNum <= parkingPage + 1)) {
                                                                return (
                                                                    <Pagination.Item
                                                                        key={pageNum}
                                                                        active={pageNum === parkingPage}
                                                                        onClick={() => setParkingPage(pageNum)}
                                                                    >
                                                                        {pageNum}
                                                                    </Pagination.Item>
                                                                );
                                                            }
                                                            if (pageNum === parkingPage - 2 || pageNum === parkingPage + 2) {
                                                                return <Pagination.Ellipsis key={pageNum} disabled />;
                                                            }
                                                            return null;
                                                        })}
                                                        <Pagination.Next 
                                                            disabled={parkingPage === totalParkingPages} 
                                                            onClick={() => setParkingPage(prev => Math.min(totalParkingPages, prev + 1))} 
                                                        />
                                                        <Pagination.Last 
                                                            disabled={parkingPage === totalParkingPages} 
                                                            onClick={() => setParkingPage(totalParkingPages)} 
                                                        />
                                                    </Pagination>
                                                )}
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <div className="text-center py-4 text-muted small">
                                        <i className="bi bi-inbox fs-2 d-block mb-1 text-secondary"></i>
                                        {parkingSearch ? 'Không tìm thấy lượt xe nào phù hợp từ khóa tìm kiếm' : 'Không có lượt xe gửi theo lượt nào'}
                                    </div>
                                )}
                            </Card>
                        </>
                    );
                })()}

                {/* Printable Signature Footer */}
                <div className="print-only-footer mt-5 pt-4 text-end">
                    <Row>
                        <Col className="text-center ms-auto" md={4}>
                            <p className="fw-bold mb-1">NGƯỜI LẬP BÁO CÁO</p>
                            <p className="small text-muted mb-5">(Ký và ghi rõ họ tên)</p>
                            <p className="fw-bold">Ban Quản Lý Bãi Xe IUH Parking</p>
                        </Col>
                    </Row>
                </div>
            </Container>
        </div>
    );
};

export default AdminRevenue;
