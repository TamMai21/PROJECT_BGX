import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    StatusBar,
    ActivityIndicator,
    RefreshControl
} from 'react-native';
import { MaterialIcons, FontAwesome5, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector, useDispatch } from 'react-redux';
import { fetchParkingData } from '../redux/slice/userSlice';

const ParkingHistoryScreen = ({ navigation }) => {
    const dispatch = useDispatch();
    const user = useSelector(state => state.user);
    
    // Lấy parking data từ Redux
    const { 
        parkingLots, 
        tickets, 
        parkingLoading, 
        lastParkingFetch, 
        cacheTimeout 
    } = useSelector(state => state.user);
    
    const [refreshing, setRefreshing] = useState(false);
    const [localLoading, setLocalLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Fetch data với cache check
    const fetchData = useCallback(async (forceRefresh = false) => {
        const now = Date.now();
        const shouldFetch = forceRefresh || !lastParkingFetch || (now - lastParkingFetch > cacheTimeout);

        if (!shouldFetch && parkingLots.length > 0) {
            return;
        }

        try {
            if (forceRefresh) {
                setRefreshing(true);
            } else {
                setLocalLoading(true);
            }
            
            await dispatch(fetchParkingData(user)).unwrap();
            setCurrentPage(1);
        } catch (error) {
            console.log("❌ Error fetching data:", error);
        } finally {
            setLocalLoading(false);
            setRefreshing(false);
        }
    }, [dispatch, user, lastParkingFetch, cacheTimeout, parkingLots.length]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const onRefresh = async () => {
        await fetchData(true);
    };

    // Get parking lot info
    const getParkingLotInfo = useCallback((stationId) => {
        const parkingLot = parkingLots.find(lot => lot.parkingLotName === stationId);
        return {
            description: parkingLot?.description || 'N/A',
            address: parkingLot?.description || 'N/A'
        };
    }, [parkingLots]);

    // Tính phí từ detail - ưu tiên cost lưu trong DB, fallback 4000
    const getCost = (detail, ticket) => {
        if (detail?.cost !== undefined && detail?.cost !== null) return Number(detail.cost);
        if (ticket?.price !== undefined && ticket?.price !== null) return Number(ticket.price);
        return 4000;
    };

    // Lấy phương thức thanh toán
    const getPaymentMethod = (detail) => {
        return detail?.paymentMethod || null;
    };

    // Lấy tên gói (nếu có)
    const getPackageName = (detail) => {
        return detail?.packageName || null;
    };

    // Calculate duration
    const calculateDuration = (timeIn, timeOut) => {
        if (!timeIn) return '-';
        const checkInTime = new Date(timeIn);
        const checkOutTime = timeOut ? new Date(timeOut) : new Date();
        const diffMs = checkOutTime - checkInTime;
        if (diffMs <= 0) return '-';
        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        return `${hours}h ${minutes}m`;
    };

    // Format time
    const formatTime = (timeStr) => {
        if (!timeStr) return null;
        const date = new Date(timeStr);
        if (isNaN(date.getTime())) return null;
        return date.toLocaleString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Format biển số xe chuẩn Việt Nam (12b116888 -> 12B1-168.88)
    const formatLicensePlate = (plate) => {
        if (!plate || plate === 'N/A') return 'N/A';
        const clean = String(plate).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (/^[0-9]{2}[A-Z][0-9A-Z]?[0-9]{5}$/.test(clean)) {
            return `${clean.slice(0, 4)}-${clean.slice(4, 7)}.${clean.slice(7)}`;
        }
        if (/^[0-9]{2}[A-Z][0-9A-Z]?[0-9]{4}$/.test(clean)) {
            return `${clean.slice(0, 4)}-${clean.slice(4)}`;
        }
        return clean;
    };

    // Flatten detailInOut into history items với useMemo
    const historyItems = useMemo(() => {
        return tickets.flatMap(ticket => {
            const details = (ticket.detailInOut && Array.isArray(ticket.detailInOut) && ticket.detailInOut.length > 0)
                ? ticket.detailInOut
                : [ticket];

            return details.map((detail, index) => {
                const parkingLotInfo = getParkingLotInfo(ticket.stationId);
                const timeIn = detail.timeIn || ticket.timeIn;
                const timeOut = detail.timeOut !== undefined ? detail.timeOut : ticket.timeOut;
                const cost = getCost(detail, ticket);
                const paymentMethod = getPaymentMethod(detail);
                const packageName = getPackageName(detail);
                const duration = calculateDuration(timeIn, timeOut);
                const isParking = !timeOut;

                const plate = detail.vehicle?.plate || detail.licensePlate || ticket.licensePlate || 'N/A';
                const vType = detail.vehicle?.type || detail.vehicleType || ticket.vehicleType;
                const isPackagePayment = (cost === 0 && packageName) || (paymentMethod && paymentMethod !== 'Ví điện tử' && paymentMethod !== 'Tiền mặt / QR' && cost === 0);

                return {
                    id: `${ticket._id || ticket.id}_${index}`,
                    ticketId: ticket._id || ticket.id,
                    userCode: ticket.userCode,
                    stationId: ticket.stationId,
                    parkingLot: ticket.parkingLotName || detail.parkingLotName || parkingLotInfo.description,
                    location: parkingLotInfo.address,
                    vehiclePlate: plate,
                    vehicleType: vType === 'Car' ? 'Ô tô' : 'Xe máy',
                    vehicleTypeEn: vType,
                    checkInTime: formatTime(timeIn) || 'N/A',
                    checkOutTime: isParking ? 'Đang gửi' : (formatTime(timeOut) || 'N/A'),
                    checkInRaw: timeIn,
                    checkOutRaw: timeOut,
                    duration,
                    cost,
                    paymentMethod,
                    packageName,
                    isPackagePayment,
                    status: isParking ? 'parking' : 'completed',
                    ref: detail.ref || ticket.ref || null,
                    isManual: Boolean(detail.isManual || detail.entryMethod === "MANUAL" || String(detail.ref || "").startsWith("MANUAL_")),
                    entryMethod: detail.entryMethod || "RFID",
                    detail
                };
            });
        });
    }, [tickets, getParkingLotInfo]);

    // Sort by newest check-in time
    const sortedItems = useMemo(() => {
        return [...historyItems].sort((a, b) => {
            return new Date(b.checkInRaw || 0) - new Date(a.checkInRaw || 0);
        });
    }, [historyItems]);

    // Pagination
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = sortedItems.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(sortedItems.length / itemsPerPage);

    // Total price - chỉ tính những lượt đã hoàn thành, dùng cost thực từ DB
    const totalPrice = useMemo(() => {
        return sortedItems
            .filter(item => item.status === 'completed')
            .reduce((sum, item) => sum + (item.cost || 0), 0);
    }, [sortedItems]);

    const formatCurrency = (amount) => {
        const n = Number(amount) || 0;
        return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + ' đ';
    };

    const getVehicleIcon = (vehicleType) => {
        return vehicleType === 'Car' ? 'car' : 'motorcycle';
    };

    // Render phần hiển thị giá/phương thức thanh toán
    const renderPriceSection = (item) => {
        if (item.isPackagePayment) {
            return (
                <View style={styles.packageBadge}>
                    <Text style={styles.packageBadgeText}>
                        0 đ (Miễn phí gói)
                    </Text>
                </View>
            );
        }
        return (
            <Text style={styles.priceValue}>{formatCurrency(item.cost)}</Text>
        );
    };

    const handlePressItem = (item) => {
        navigation.navigate('ParkingHistoryDetail', {
            parkingRecord: {
                ...item,
                location: `${item.stationId} - ${item.parkingLot}`,
                address: item.location,
                timeIn: item.checkInTime,
                timeOut: item.checkOutTime,
                duration: item.duration,
                fee: item.cost,
                status: item.status,
                vehiclePlate: item.vehiclePlate,
                vehicleType: item.vehicleType,
                paymentMethod: item.isPackagePayment
                    ? (item.packageName || (item.paymentMethod && item.paymentMethod !== 'Ví điện tử' && item.paymentMethod !== 'Tiền mặt / QR' ? item.paymentMethod : 'Gói xe thành viên'))
                    : (item.paymentMethod || 'Ví điện tử SmartPark'),
                ticketId: item.ticketId || item.id,
            }
        });
    };

    const renderHistoryItem = ({ item }) => (
        <TouchableOpacity 
            style={styles.historyItem}
            activeOpacity={0.85}
            onPress={() => handlePressItem(item)}
        >
            <View style={styles.historyItemHeader}>
                <View style={styles.historyItemLeft}>
                    <View style={[
                        styles.iconContainer,
                        { backgroundColor: item.status === 'parking' ? '#FFF7ED' : '#F1F5F9' }
                    ]}>
                        <Ionicons
                            name={item.vehicleTypeEn === 'Car' ? 'car-outline' : 'bicycle-outline'}
                            size={22}
                            color={item.status === 'parking' ? '#EA580C' : '#1E293B'}
                        />
                    </View>
                    <View style={styles.headerInfo}>
                        <View style={styles.plateRow}>
                            <View style={styles.plateBadgeBox}>
                                <Text style={styles.vehiclePlate}>{formatLicensePlate(item.vehiclePlate)}</Text>
                            </View>
                            {item.isManual && (
                                <View style={styles.manualPill}>
                                    <Text style={styles.manualPillText}>Nhập tay</Text>
                                </View>
                            )}
                        </View>
                        <Text style={styles.vehicleType}>{item.vehicleType}</Text>
                    </View>
                </View>
                <View style={[
                    styles.statusBadge,
                    { backgroundColor: item.status === 'parking' ? '#FFF3E0' : '#E8F5E9' }
                ]}>
                    <Text style={[
                        styles.statusText,
                        { color: item.status === 'parking' ? '#F57C00' : '#2E7D32' }
                    ]}>
                        {item.status === 'parking' ? 'Đang gửi' : 'Hoàn thành'}
                    </Text>
                </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.historyDetails}>
                <View style={styles.detailRow}>
                    <View style={styles.detailLeft}>
                        <Ionicons name="location-outline" size={16} color="#64748B" />
                        <Text style={styles.detailLabel}>Bãi đỗ</Text>
                    </View>
                    <Text style={styles.detailValue} numberOfLines={1}>
                        {item.stationId} - {item.parkingLot}
                    </Text>
                </View>

                <View style={styles.detailRow}>
                    <View style={styles.detailLeft}>
                        <Ionicons name="log-in-outline" size={16} color="#64748B" />
                        <Text style={styles.detailLabel}>Thời gian vào</Text>
                    </View>
                    <Text style={styles.detailValue}>{item.checkInTime}</Text>
                </View>

                <View style={styles.detailRow}>
                    <View style={styles.detailLeft}>
                        <Ionicons name="log-out-outline" size={16} color="#64748B" />
                        <Text style={styles.detailLabel}>Thời gian ra</Text>
                    </View>
                    <Text style={[
                        styles.detailValue,
                        item.status === 'parking' && styles.parkingText
                    ]}>
                        {item.checkOutTime}
                    </Text>
                </View>

                <View style={styles.detailRow}>
                    <View style={styles.detailLeft}>
                        <Ionicons name="time-outline" size={16} color="#64748B" />
                        <Text style={styles.detailLabel}>Thời lượng</Text>
                    </View>
                    <Text style={styles.detailValue}>{item.duration}</Text>
                </View>

                {item.status === 'completed' && (
                    <>
                        <View style={styles.divider} />
                        {/* Phương thức thanh toán */}
                        {(item.paymentMethod || item.isPackagePayment) && (
                            <View style={styles.detailRow}>
                                <View style={styles.detailLeft}>
                                    <Ionicons name="card-outline" size={16} color="#64748B" />
                                    <Text style={styles.detailLabel}>Phương thức</Text>
                                </View>
                                <Text style={[
                                    styles.detailValue,
                                    item.isPackagePayment && { color: '#2E7D32', fontWeight: '600' }
                                ]}>
                                    {item.isPackagePayment
                                        ? (item.packageName || (item.paymentMethod && item.paymentMethod !== 'Ví điện tử' && item.paymentMethod !== 'Tiền mặt / QR' ? item.paymentMethod : 'Gói xe thành viên'))
                                        : item.paymentMethod}
                                </Text>
                            </View>
                        )}
                        {/* Phí gửi xe */}
                        <View style={[styles.detailRow, styles.priceRow]}>
                            <View style={styles.detailLeft}>
                                <Ionicons name="wallet-outline" size={16} color="#1565C0" />
                                <Text style={styles.priceLabel}>Phí gửi xe</Text>
                            </View>
                            {renderPriceSection(item)}
                        </View>
                    </>
                )}

                <View style={styles.viewDetailFooter}>
                    <Text style={styles.viewDetailText}>Xem chi tiết & minh chứng</Text>
                    <Ionicons name="chevron-forward" size={16} color="#1565C0" />
                </View>
            </View>
        </TouchableOpacity>
    );

    const renderEmptyList = () => {
        if ((parkingLoading || localLoading) && !refreshing) {
            return (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#1565C0" />
                    <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
                </View>
            );
        }
        return (
            <View style={styles.emptyContainer}>
                <FontAwesome5 name="inbox" size={64} color="#BDBDBD" />
                <Text style={styles.emptyText}>Chưa có lịch sử gửi xe</Text>
                <Text style={styles.emptySubText}>Các giao dịch gửi xe sẽ hiển thị ở đây</Text>
            </View>
        );
    };

    const renderPagination = () => {
        if (sortedItems.length <= itemsPerPage) return null;

        return (
            <View style={styles.paginationContainer}>
                <TouchableOpacity
                    style={[styles.paginationButton, currentPage === 1 && styles.paginationButtonDisabled]}
                    onPress={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                >
                    <FontAwesome5 name="chevron-left" size={20} color={currentPage === 1 ? '#BDBDBD' : '#1565C0'} />
                </TouchableOpacity>

                <View style={styles.paginationInfo}>
                    <Text style={styles.paginationText}>
                        Trang {currentPage} / {totalPages}
                    </Text>
                    <Text style={styles.paginationSubText}>
                        ({sortedItems.length} lần gửi xe)
                    </Text>
                </View>

                <TouchableOpacity
                    style={[styles.paginationButton, currentPage === totalPages && styles.paginationButtonDisabled]}
                    onPress={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                >
                    <FontAwesome5 name="chevron-right" size={20} color={currentPage === totalPages ? '#BDBDBD' : '#1565C0'} />
                </TouchableOpacity>
            </View>
        );
    };

    const handleGoBack = () => {
        if (navigation && navigation.canGoBack()) {
            navigation.goBack();
        } else {
            navigation.navigate('Main');
        }
    };

    return (
        <SafeAreaView style={styles.safeArea} edges={['top']}>
            <StatusBar barStyle="light-content" backgroundColor="#1565C0" />

            <View style={styles.header}>
                <TouchableOpacity onPress={handleGoBack}>
                    <FontAwesome5 name="arrow-left" size={24} color="white" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Lịch sử gửi xe</Text>
                <TouchableOpacity onPress={onRefresh}>
                    <FontAwesome5 name="sync" size={24} color="white" />
                </TouchableOpacity>
            </View>

            <View style={styles.container}>

            <View style={styles.summaryCard}>
                <View style={styles.summaryItem}>
                    <FontAwesome5 name="car" size={24} color="#1565C0" />
                    <Text style={styles.summaryLabel}>Tổng lượt gửi</Text>
                    <Text style={styles.summaryValue}>{sortedItems.length}</Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryItem}>
                    <FontAwesome5 name="parking" size={24} color="#F57C00" />
                    <Text style={styles.summaryLabel}>Đang gửi</Text>
                    <Text style={[styles.summaryValue, { color: '#F57C00' }]}>
                        {sortedItems.filter(item => item.status === 'parking').length}
                    </Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryItem}>
                    <FontAwesome5 name="wallet" size={24} color="#2E7D32" />
                    <Text style={styles.summaryLabel}>Tổng chi phí</Text>
                    <Text style={[styles.summaryValue, { color: '#2E7D32', fontSize: 16 }]}>
                        {formatCurrency(totalPrice)}
                    </Text>
                </View>
            </View>

            <FlatList
                data={currentItems}
                renderItem={renderHistoryItem}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContainer}
                ListEmptyComponent={renderEmptyList}
                ListFooterComponent={renderPagination}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={['#1565C0']}
                    />
                }
            />
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#1565C0',
    },
    container: { 
        flex: 1, 
        backgroundColor: '#F5F5F5' 
    },
    header: {
        backgroundColor: '#1565C0',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
        paddingHorizontal: 16,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    headerTitle: { 
        color: 'white', 
        fontSize: 20, 
        fontWeight: '700' 
    },
    summaryCard: {
        backgroundColor: 'white',
        margin: 16,
        marginBottom: 8,
        padding: 20,
        borderRadius: 12,
        flexDirection: 'row',
        justifyContent: 'space-around',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
    },
    summaryItem: { 
        alignItems: 'center', 
        gap: 4, 
        flex: 1
    },
    summaryLabel: { 
        fontSize: 12, 
        color: '#757575', 
        marginTop: 4, 
        textAlign: 'center' 
    },
    summaryValue: { 
        fontSize: 18, 
        fontWeight: '700', 
        color: '#1565C0', 
        marginTop: 2 
    },
    summaryDivider: { 
        width: 1, 
        backgroundColor: '#E0E0E0' 
    },
    listContainer: { 
        padding: 16, 
        paddingTop: 8 
    },
    historyItem: {
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    historyItemHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    historyItemLeft: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        flex: 1 
    },
    iconContainer: {
        width: 38,
        height: 38,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    headerInfo: { 
        flex: 1 
    },
    plateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 3,
    },
    plateBadgeBox: {
        backgroundColor: '#FFFFFF',
        borderColor: '#1E293B',
        borderWidth: 1.5,
        borderRadius: 6,
        paddingHorizontal: 7,
        paddingVertical: 2,
    },
    vehiclePlate: { 
        fontSize: 14, 
        fontWeight: '800', 
        color: '#0F172A',
        fontFamily: 'monospace',
        letterSpacing: 0.5,
    },
    manualPill: {
        backgroundColor: '#FEF3C7',
        borderColor: '#FCD34D',
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 6,
        paddingVertical: 1,
        marginLeft: 6,
    },
    manualPillText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#92400E',
    },
    vehicleType: { 
        fontSize: 13, 
        color: '#757575' 
    },
    statusBadge: { 
        paddingHorizontal: 10, 
        paddingVertical: 4, 
        borderRadius: 12 
    },
    statusText: { 
        fontSize: 12, 
        fontWeight: '600' 
    },
    divider: { 
        height: 1, 
        backgroundColor: '#E0E0E0', 
        marginVertical: 12 
    },
    historyDetails: { 
        gap: 10 
    },
    detailRow: { 
        flexDirection: 'row', 
        justifyContent: 'space-between', 
        alignItems: 'center' 
    },
    detailLeft: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        gap: 6, 
        minWidth: 130 
    },
    detailLabel: { 
        fontSize: 14, 
        color: '#757575' 
    },
    detailValue: { 
        fontSize: 14, 
        color: '#212121', 
        fontWeight: '500', 
        flex: 1, 
        textAlign: 'right' 
    },
    parkingText: { 
        color: '#F57C00', 
        fontWeight: '600' 
    },
    priceRow: { 
        marginTop: 4, 
        paddingTop: 4 
    },
    priceLabel: { 
        fontSize: 15, 
        color: '#1565C0', 
        fontWeight: '600' 
    },
    priceValue: { 
        fontSize: 17, 
        color: '#1565C0', 
        fontWeight: '700' 
    },
    packageBadge: {
        backgroundColor: '#E8F5E9',
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: '#A5D6A7',
    },
    packageBadgeText: {
        fontSize: 13,
        color: '#1B5E20',
        fontWeight: '700',
    },
    loadingContainer: { 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center' 
    },
    loadingText: { 
        marginTop: 12, 
        fontSize: 16, 
        color: '#757575' 
    },
    emptyContainer: { 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        paddingVertical: 60 
    },
    emptyText: { 
        fontSize: 18, 
        fontWeight: '600', 
        color: '#757575', 
        marginTop: 16 
    },
    emptySubText: { 
        fontSize: 14, 
        color: '#9E9E9E', 
        marginTop: 8 
    },
    paginationContainer: { 
        flexDirection: 'row', 
        justifyContent: 'center', 
        alignItems: 'center', 
        paddingVertical: 20, 
        gap: 16 
    },  
    paginationButton: {
        width: 40, height: 40, borderRadius: 20, backgroundColor: 'white',
        justifyContent: 'center', alignItems: 'center', elevation: 2,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1, shadowRadius: 4,
    },
    paginationButtonDisabled: {
        opacity: 0.5,
    },
    paginationInfo: { 
        alignItems: 'center' 
    },
    paginationText: { 
        fontSize: 16, 
        fontWeight: '600', 
        color: '#212121' 
    },
    paginationSubText: { 
        fontSize: 12, 
        color: '#757575', 
        marginTop: 2 
    },
    viewDetailFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        paddingTop: 10,
        marginTop: 6,
        borderTopWidth: 1,
        borderTopColor: '#EEF2F6',
    },
    viewDetailText: {
        fontSize: 12.5,
        color: '#1565C0',
        fontWeight: '600',
        marginRight: 2,
    },
});

export default ParkingHistoryScreen;