import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    StatusBar,
    TextInput,
    Alert
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import VnPayModal from '../components/VnPayModal';
import { SafeAreaView } from 'react-native-safe-area-context';

const TopUpScreen = ({ navigation }) => {
    const [amount, setAmount] = useState('');
    const [selectedMethod, setSelectedMethod] = useState(null);
    const [showModal, setShowModal] = useState(false);

    const paymentMethods = [
        {
            id: 1,
            type: 'vnpay',
            name: 'Cổng VNPAY (ATM / QR Pay / Visa)',
            number: 'Cổng nạp chính thức',
            icon: 'payment',
            color: '#005baa'
        },
        {
            id: 2,
            type: 'vietqr',
            name: 'Chuyển khoản VietQR 24/7',
            number: 'Nạp tiền tự động',
            icon: 'qr-code-scanner',
            color: '#1565C0'
        },
        {
            id: 3,
            type: 'momo',
            name: 'Ví điện tử MoMo',
            number: 'Liên kết nạp nhanh',
            icon: 'account-balance-wallet',
            color: '#a21caf'
        }
    ];

    const quickAmounts = [
        { value: 100000, label: '100K' },
        { value: 200000, label: '200K' },
        { value: 500000, label: '500K' },
        { value: 1000000, label: '1M' }
    ];

    const handleTopUp = () => {
        if (!amount || parseInt(amount) < 10000) {
            Alert.alert('Lỗi', 'Vui lòng nhập số tiền tối thiểu 10.000đ');
            return;
        }
        if (!selectedMethod) {
            Alert.alert('Lỗi', 'Vui lòng chọn phương thức thanh toán');
            return;
        }
        setShowModal(true);
    };

    const formatCurrency = (value) => {
        if (!value) return '0đ';
        return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + 'đ';
    };

    return (
        <>
            <SafeAreaView style={styles.safeArea} edges={['top']}>
                <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
                
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()}>
                        <Ionicons name="arrow-back" size={24} color="white" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Nạp tiền</Text>
                    <View style={{ width: 24 }} />
                </View>

                <View style={styles.container}>
                    <ScrollView 
                    style={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Info Banner */}
                    <View style={styles.infoBanner}>
                        <MaterialIcons name="info-outline" size={24} color="#1565C0" />
                        <Text style={styles.infoBannerText}>
                            Nạp tiền vào ví để thanh toán nhanh chóng và tiện lợi
                        </Text>
                    </View>

                    {/* Amount Section */}
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <MaterialIcons name="payments" size={22} color="#1565C0" />
                            <Text style={styles.sectionTitle}>Số tiền nạp</Text>
                        </View>

                        <View style={styles.amountInputContainer}>
                            <TextInput
                                style={styles.amountInput}
                                placeholder="Nhập số tiền"
                                placeholderTextColor="#B0BEC5"
                                keyboardType="numeric"
                                value={amount}
                                onChangeText={(text) => setAmount(text.replace(/[^0-9]/g, ''))}
                            />
                            <Text style={styles.amountCurrency}>đ</Text>
                        </View>

                        {amount && (
                            <Text style={styles.amountDisplay}>
                                {formatCurrency(amount)}
                            </Text>
                        )}

                        <View style={styles.minAmountContainer}>
                            <MaterialIcons name="info" size={14} color="#78909C" />
                            <Text style={styles.minAmountText}>Tối thiểu 10.000đ</Text>
                        </View>

                        {/* Quick Amounts */}
                        <View style={styles.quickAmountGrid}>
                            {quickAmounts.map((item) => (
                                <TouchableOpacity
                                    key={item.value}
                                    style={[
                                        styles.quickAmountButton,
                                        parseInt(amount) === item.value && styles.quickAmountButtonActive,
                                    ]}
                                    onPress={() => setAmount(item.value.toString())}
                                    activeOpacity={0.7}
                                >
                                    <Text
                                        style={[
                                            styles.quickAmountText,
                                            parseInt(amount) === item.value && styles.quickAmountTextActive,
                                        ]}
                                    >
                                        {item.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    {/* Payment Method Section */}
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <MaterialIcons name="payment" size={22} color="#1565C0" />
                            <Text style={styles.sectionTitle}>Phương thức thanh toán</Text>
                        </View>

                        {paymentMethods.map((method) => (
                            <TouchableOpacity
                                key={method.id}
                                style={[
                                    styles.methodCard,
                                    selectedMethod?.id === method.id && styles.methodCardActive,
                                ]}
                                onPress={() => setSelectedMethod(method)}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.methodIconContainer, { backgroundColor: `${method.color}15` }]}>
                                    <View style={[styles.methodIcon, { backgroundColor: method.color }]}>
                                        <MaterialIcons name={method.icon} size={20} color="white" />
                                    </View>
                                </View>
                                <View style={styles.methodInfo}>
                                    <Text style={styles.methodName}>{method.name}</Text>
                                    <Text style={styles.methodNumber}>{method.number}</Text>
                                </View>
                                {selectedMethod?.id === method.id && (
                                    <MaterialIcons name="check-circle" size={20} color="#4CAF50" />
                                )}
                            </TouchableOpacity>
                        ))}

                        <TouchableOpacity
                            style={styles.addMethodButton}
                            onPress={() => navigation.navigate('AddPaymentMethod')}
                        >
                            <MaterialIcons name="add-circle-outline" size={20} color="#1565C0" />
                            <Text style={styles.addMethodText}>Thêm phương thức</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>

                {/* Footer */}
                <View style={styles.footer}>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Số tiền nạp</Text>
                        <Text style={styles.summaryAmount}>{formatCurrency(amount)}</Text>
                    </View>
                    <TouchableOpacity
                        style={[
                            styles.topUpButton,
                            (!amount || !selectedMethod) && styles.topUpButtonDisabled,
                        ]}
                        onPress={handleTopUp}
                        disabled={!amount || !selectedMethod}
                        activeOpacity={0.8}
                    >
                        <MaterialIcons name="account-balance-wallet" size={22} color="white" />
                        <Text style={styles.topUpButtonText}>Nạp Tiền Ngay</Text>
                    </TouchableOpacity>
                </View>
                </View>
            </SafeAreaView>

            {selectedMethod && (
                <VnPayModal
                    visible={showModal}
                    orderId={Math.floor(Math.random() * 1000000).toString()}
                    amount={parseInt(amount)}
                    orderInfo={`Nạp tiền từ ${selectedMethod.name}`}
                    onClose={(result) => {
                        setShowModal(false);
                        if (result?.success) {
                            navigation.navigate('PaymentSuccess', {
                                amount: parseInt(amount),
                                description: `Nạp tiền từ ${selectedMethod.name}`,
                                type: 'topup',
                                paymentMethod: selectedMethod.name,
                                date: new Date().toISOString()
                            });
                        } else if (!result?.cancelled) {
                            Alert.alert('Thanh toán thất bại', 'Vui lòng thử lại.');
                        }
                    }}
                />
            )}
        </>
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
    infoBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#E3F2FD',
        marginHorizontal: 16,
        marginTop: 16,
        marginBottom: 16,
        padding: 16,
        borderRadius: 12,
        gap: 12,
    },
    infoBannerText: {
        flex: 1,
        fontSize: 13,
        color: '#0D47A1',
        fontWeight: '500',
        lineHeight: 18,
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
        fontSize: 14,
        fontWeight: '700',
        color: '#546E7A',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    amountInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: '#E0E0E0',
        borderRadius: 10,
        paddingHorizontal: 16,
        backgroundColor: '#FAFAFA',
        marginBottom: 8,
    },
    amountInput: {
        flex: 1,
        fontSize: 24,
        fontWeight: '700',
        color: '#212121',
        paddingVertical: 12,
    },
    amountCurrency: {
        fontSize: 24,
        fontWeight: '700',
        color: '#78909C',
    },
    amountDisplay: {
        fontSize: 14,
        color: '#1565C0',
        fontWeight: '600',
        marginBottom: 8,
    },
    minAmountContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 16,
    },
    minAmountText: {
        fontSize: 12,
        color: '#78909C',
    },
    quickAmountGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    quickAmountButton: {
        flex: 1,
        minWidth: '22%',
        borderWidth: 1.5,
        borderColor: '#E0E0E0',
        borderRadius: 10,
        paddingVertical: 12,
        alignItems: 'center',
        backgroundColor: '#FAFAFA',
    },
    quickAmountButtonActive: {
        borderColor: '#1565C0',
        backgroundColor: '#E3F2FD',
    },
    quickAmountText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#78909C',
    },
    quickAmountTextActive: {
        color: '#1565C0',
    },
    methodCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 10,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    methodCardActive: {
        borderColor: '#4CAF50',
        backgroundColor: '#F1F8F4',
    },
    methodIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    methodIcon: {
        width: 36,
        height: 36,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    methodInfo: {
        flex: 1,
    },
    methodName: {
        fontSize: 15,
        fontWeight: '600',
        color: '#212121',
        marginBottom: 2,
    },
    methodNumber: {
        fontSize: 12,
        color: '#78909C',
    },
    addMethodButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        gap: 6,
    },
    addMethodText: {
        fontSize: 14,
        color: '#1565C0',
        fontWeight: '600',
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
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    summaryLabel: {
        fontSize: 15,
        color: '#78909C',
        fontWeight: '600',
    },
    summaryAmount: {
        fontSize: 24,
        fontWeight: '700',
        color: '#1565C0',
    },
    topUpButton: {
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
    topUpButtonDisabled: {
        backgroundColor: '#BDBDBD',
        elevation: 0,
    },
    topUpButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
});

export default TopUpScreen;