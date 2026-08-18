import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, ScrollView } from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const TransferSuccessScreen = ({ navigation, route }) => {
    const { amount, recipientId, date, description } = route.params;

    const formatCurrency = (value) => {
        if (!value) return '0đ';
        return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + 'đ';
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleString('vi-VN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const DetailRow = ({ icon, label, value }) => (
        <View style={styles.detailRow}>
            <View style={styles.detailLeft}>
                <View style={styles.detailIconContainer}>
                    <MaterialIcons name={icon} size={18} color="#1565C0" />
                </View>
                <Text style={styles.detailLabel}>{label}</Text>
            </View>
            <Text style={styles.detailValue}>{value}</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.safeArea} edges={['top']}>
            <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
            
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.navigate('Main')}>
                    <Ionicons name="close" size={24} color="white" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Chi tiết giao dịch</Text>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.container}>
                <ScrollView 
                style={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {/* Success Card */}
                <View style={styles.successCard}>
                    <View style={styles.successIconContainer}>
                        <View style={styles.successIconInner}>
                            <MaterialIcons name="check-circle" size={64} color="#4CAF50" />
                        </View>
                    </View>
                    <Text style={styles.successTitle}>Chuyển tiền thành công</Text>
                    <Text style={styles.successSubtitle}>
                        Giao dịch đã được xử lý thành công
                    </Text>
                    <View style={styles.amountContainer}>
                        <Text style={styles.amountLabel}>Số tiền</Text>
                        <Text style={styles.successAmount}>{formatCurrency(amount)}</Text>
                    </View>
                </View>

                {/* Transaction Details */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <MaterialIcons name="receipt-long" size={22} color="#1565C0" />
                        <Text style={styles.sectionTitle}>Thông tin giao dịch</Text>
                    </View>

                    <DetailRow icon="person-outline" label="Người nhận" value={recipientId} />
                    <View style={styles.divider} />
                    
                    <DetailRow icon="payments" label="Số tiền" value={formatCurrency(amount)} />
                    <View style={styles.divider} />
                    
                    <DetailRow icon="description" label="Nội dung" value={description} />
                    <View style={styles.divider} />
                    
                    <DetailRow icon="schedule" label="Thời gian" value={formatDate(date)} />
                </View>

                {/* Status Card */}
                <View style={styles.statusCard}>
                    <MaterialIcons name="verified" size={24} color="#4CAF50" />
                    <View style={styles.statusContent}>
                        <Text style={styles.statusTitle}>Giao dịch đã hoàn tất</Text>
                        <Text style={styles.statusText}>
                            Người nhận đã nhận được tiền trong tài khoản
                        </Text>
                    </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.actionsCard}>
                    <TouchableOpacity 
                        style={styles.actionButton}
                        onPress={() => navigation.navigate('TransactionHistory')}
                    >
                        <View style={styles.actionIconContainer}>
                            <MaterialIcons name="history" size={20} color="#1565C0" />
                        </View>
                        <Text style={styles.actionText}>Xem lịch sử</Text>
                        <Ionicons name="chevron-forward" size={20} color="#BDBDBD" />
                    </TouchableOpacity>

                    <View style={styles.divider} />

                    <TouchableOpacity 
                        style={styles.actionButton}
                        onPress={() => navigation.navigate('Main')}
                    >
                        <View style={styles.actionIconContainer}>
                            <MaterialIcons name="home" size={20} color="#1565C0" />
                        </View>
                        <Text style={styles.actionText}>Về trang chủ</Text>
                        <Ionicons name="chevron-forward" size={20} color="#BDBDBD" />
                    </TouchableOpacity>
                </View>
            </ScrollView>

            {/* Footer */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.doneButton}
                    onPress={() => navigation.navigate('Main')}
                    activeOpacity={0.8}
                >
                    <MaterialIcons name="check" size={22} color="white" />
                    <Text style={styles.doneButtonText}>Hoàn Tất</Text>
                </TouchableOpacity>
            </View>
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
        backgroundColor: '#F8F9FA',
    },
    header: {
        backgroundColor: '#1565C0',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        paddingHorizontal: 16,
    },
    headerTitle: {
        color: 'white',
        fontSize: 18,
        fontWeight: '600',
    },
    content: {
        flex: 1,
    },
    successCard: {
        backgroundColor: 'white',
        paddingVertical: 40,
        paddingHorizontal: 24,
        alignItems: 'center',
        marginBottom: 16,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
    },
    successIconContainer: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#E8F5E9',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    successIconInner: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'white',
        justifyContent: 'center',
        alignItems: 'center',
    },
    successTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#212121',
        marginBottom: 8,
        textAlign: 'center',
    },
    successSubtitle: {
        fontSize: 14,
        color: '#78909C',
        marginBottom: 24,
        textAlign: 'center',
    },
    amountContainer: {
        alignItems: 'center',
    },
    amountLabel: {
        fontSize: 13,
        color: '#78909C',
        marginBottom: 4,
    },
    successAmount: {
        fontSize: 36,
        fontWeight: '700',
        color: '#4CAF50',
    },
    section: {
        backgroundColor: 'white',
        paddingVertical: 20,
        paddingHorizontal: 16,
        marginBottom: 16,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
        gap: 10,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#212121',
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
    },
    detailLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        gap: 12,
    },
    detailIconContainer: {
        width: 36,
        height: 36,
        borderRadius: 8,
        backgroundColor: '#E3F2FD',
        justifyContent: 'center',
        alignItems: 'center',
    },
    detailLabel: {
        fontSize: 14,
        color: '#78909C',
        fontWeight: '500',
    },
    detailValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#212121',
        maxWidth: '50%',
        textAlign: 'right',
    },
    divider: {
        height: 1,
        backgroundColor: '#F5F5F5',
    },
    statusCard: {
        flexDirection: 'row',
        backgroundColor: '#E8F5E9',
        marginHorizontal: 16,
        marginBottom: 16,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        gap: 12,
    },
    statusContent: {
        flex: 1,
    },
    statusTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#2E7D32',
        marginBottom: 2,
    },
    statusText: {
        fontSize: 13,
        color: '#558B2F',
    },
    actionsCard: {
        backgroundColor: 'white',
        marginHorizontal: 16,
        marginBottom: 24,
        borderRadius: 12,
        overflow: 'hidden',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    actionIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: '#E3F2FD',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    actionText: {
        flex: 1,
        fontSize: 15,
        fontWeight: '600',
        color: '#212121',
    },
    footer: {
        backgroundColor: 'white',
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: '#E0E0E0',
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
    },
    doneButton: {
        backgroundColor: '#1565C0',
        borderRadius: 12,
        paddingVertical: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        elevation: 4,
        shadowColor: '#1565C0',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    doneButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
});

export default TransferSuccessScreen;