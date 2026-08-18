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
import { useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';

const WithdrawScreen = ({ navigation }) => {
    const user = useSelector(state => state.user);
    const userInfo = user.userData.userData || {
        userCode: '',
        name: '',
        phoneNumber: '',
        email: '',
        gender: true,
        dateOfBirth: '',
        address: '',
        role: '',
        balance: 0
    };
    const [amount, setAmount] = useState('');
    const [selectedMethod, setSelectedMethod] = useState(null);

    const bankAccounts = [
        {
            id: 1,
            name: 'VietinBank',
            number: '•••• 5678',
            icon: 'credit-card',
            gradient: ['#FF6B6B', '#EE5A6F']
        },
        {
            id: 2,
            name: 'BIDV',
            number: '•••• 9012',
            icon: 'credit-card',
            gradient: ['#4E54C8', '#8F94FB']
        },
        {
            id: 3,
            name: 'Vietcombank',
            number: '•••• 3456',
            icon: 'credit-card',
            gradient: ['#56ab2f', '#a8e063']
        }
    ];

    const quickAmounts = [50000, 100000, 200000, 500000];
    const walletBalance = userInfo.balance;

    const handleWithdraw = () => {
        if (!amount || parseInt(amount) < 50000) {
            Alert.alert('Lỗi', 'Vui lòng nhập số tiền tối thiểu 50.000đ');
            return;
        }

        if (parseInt(amount) > walletBalance) {
            Alert.alert('Lỗi', 'Số dư không đủ để thực hiện giao dịch này');
            return;
        }

        if (!selectedMethod) {
            Alert.alert('Lỗi', 'Vui lòng chọn tài khoản nhận tiền');
            return;
        }

        Alert.alert(
            'Xác nhận rút tiền',
            `Bạn có chắc muốn rút ${formatCurrency(amount)} về tài khoản ${selectedMethod.name}?`,
            [
                {
                    text: 'Hủy',
                    style: 'cancel',
                },
                {
                    text: 'Xác nhận',
                    onPress: () => {
                        Alert.alert('Thành công', 'Yêu cầu rút tiền đã được gửi đi và đang được xử lý!', [
                            {
                                text: 'OK',
                                onPress: () =>
                                    navigation.navigate(
                                        'PaymentSuccess',
                                        {
                                            amount: parseInt(amount),
                                            description: `Rút tiền về tài khoản ${selectedMethod.name}`,
                                            type: 'withdraw',
                                            paymentMethod: selectedMethod.name,
                                            date: new Date().toISOString()
                                        }
                                    ),
                            },
                        ]);
                    },
                },
            ]
        );
    };

    const formatCurrency = (value) => {
        if (!value) return '0 đ';
        return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + ' đ';
    };

    return (
        <SafeAreaView style={styles.safeArea} edges={['top']}>
            <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
            
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity 
                    onPress={() => navigation.goBack()}
                    style={styles.backButton}
                >
                    <Ionicons name="arrow-back" size={24} color="white" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Rút tiền</Text>
                <View style={{ width: 40 }} />
            </View>

            <View style={styles.container}>
                <ScrollView 
                style={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {/* Balance Card */}
                <View style={styles.balanceCard}>
                    <View style={styles.balanceIconContainer}>
                        <MaterialIcons name="account-balance-wallet" size={28} color="#667eea" />
                    </View>
                    <View style={styles.balanceInfo}>
                        <Text style={styles.balanceLabel}>Số dư khả dụng</Text>
                        <Text style={styles.balanceAmount}>{formatCurrency(walletBalance)}</Text>
                    </View>
                </View>

                {/* Amount Input */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Số tiền rút</Text>
                    <View style={styles.amountCard}>
                        <View style={styles.amountInputContainer}>
                            <Text style={styles.currencySymbol}>đ</Text>
                            <TextInput
                                style={styles.amountInput}
                                placeholder="0"
                                keyboardType="numeric"
                                value={amount}
                                onChangeText={(text) => setAmount(text.replace(/[^0-9]/g, ''))}
                                placeholderTextColor="#D1D5DB"
                            />
                        </View>
                        <Text style={styles.minAmount}>
                            <MaterialIcons name="info-outline" size={14} color="#8F92A1" />
                            {' '}Tối thiểu: 50.000 đ
                        </Text>

                        <View style={styles.quickAmountContainer}>
                            {quickAmounts.map((value) => (
                                <TouchableOpacity
                                    key={value}
                                    style={[
                                        styles.quickAmountButton,
                                        parseInt(amount) === value && styles.quickAmountButtonActive,
                                    ]}
                                    onPress={() => setAmount(value.toString())}
                                    activeOpacity={0.7}
                                >
                                    <Text
                                        style={[
                                            styles.quickAmountText,
                                            parseInt(amount) === value && styles.quickAmountTextActive,
                                        ]}
                                    >
                                        {formatCurrency(value)}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </View>

                {/* Bank Accounts */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Tài khoản nhận tiền</Text>
                    <View style={styles.methodsCard}>
                        {bankAccounts.map((account, index) => (
                            <TouchableOpacity
                                key={account.id}
                                style={[
                                    styles.methodItem,
                                    selectedMethod?.id === account.id && styles.methodItemActive,
                                    index === bankAccounts.length - 1 && styles.methodItemLast
                                ]}
                                onPress={() => setSelectedMethod(account)}
                                activeOpacity={0.7}
                            >
                                <View style={styles.methodLeft}>
                                    <View style={[styles.methodIconContainer, { 
                                        backgroundColor: account.gradient[0] + '20' 
                                    }]}>
                                        <MaterialIcons 
                                            name={account.icon} 
                                            size={22} 
                                            color={account.gradient[0]} 
                                        />
                                    </View>
                                    <View style={styles.methodInfo}>
                                        <Text style={styles.methodName}>{account.name}</Text>
                                        <Text style={styles.methodNumber}>{account.number}</Text>
                                    </View>
                                </View>
                                <View style={[
                                    styles.radioButton,
                                    selectedMethod?.id === account.id && styles.radioButtonActive
                                ]}>
                                    {selectedMethod?.id === account.id && (
                                        <View style={styles.radioButtonInner} />
                                    )}
                                </View>
                            </TouchableOpacity>
                        ))}

                        <TouchableOpacity
                            style={styles.addMethodButton}
                            onPress={() => navigation.navigate('AddBankAccount')}
                            activeOpacity={0.7}
                        >
                            <View style={styles.addMethodIconContainer}>
                                <MaterialIcons name="add" size={20} color="#667eea" />
                            </View>
                            <Text style={styles.addMethodText}>Thêm tài khoản ngân hàng</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Note */}
                <View style={styles.noteContainer}>
                    <View style={styles.noteIconContainer}>
                        <MaterialIcons name="access-time" size={20} color="#f59e0b" />
                    </View>
                    <Text style={styles.noteText}>
                        Thời gian xử lý rút tiền có thể mất từ 1-3 ngày làm việc tùy thuộc vào ngân hàng của bạn.
                    </Text>
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Bottom Button */}
            <View style={styles.bottomContainer}>
                <View style={styles.bottomInfo}>
                    <Text style={styles.bottomLabel}>Số tiền rút</Text>
                    <Text style={styles.bottomAmount}>
                        {amount ? formatCurrency(amount) : '0 đ'}
                    </Text>
                </View>
                <TouchableOpacity
                    style={[
                        styles.withdrawButton,
                        (!amount || !selectedMethod || parseInt(amount) > walletBalance) && styles.withdrawButtonDisabled,
                    ]}
                    onPress={handleWithdraw}
                    disabled={!amount || !selectedMethod || parseInt(amount) > walletBalance}
                    activeOpacity={0.8}
                >
                    <MaterialIcons name="arrow-forward" size={22} color="white" />
                    <Text style={styles.withdrawButtonText}>Xác nhận rút tiền</Text>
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
        backgroundColor: '#F8F9FD',
    },
    header: {
        backgroundColor: '#1565C0',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        paddingHorizontal: 20,
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'flex-start',
    },
    headerTitle: {
        color: 'white',
        fontSize: 18,
        fontWeight: '600',
        flex: 1,
        textAlign: 'center',
    },
    content: {
        flex: 1,
    },
    balanceCard: {
        backgroundColor: 'white',
        marginHorizontal: 20,
        marginTop: 20,
        marginBottom: 8,
        borderRadius: 16,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#667eea',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 3,
    },
    balanceIconContainer: {
        width: 56,
        height: 56,
        borderRadius: 16,
        backgroundColor: '#EEF2FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    balanceInfo: {
        flex: 1,
    },
    balanceLabel: {
        fontSize: 13,
        color: '#8F92A1',
        marginBottom: 6,
    },
    balanceAmount: {
        fontSize: 24,
        fontWeight: '700',
        color: '#1A1A2E',
        letterSpacing: 0.5,
    },
    section: {
        marginTop: 24,
        paddingHorizontal: 20,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1A1A2E',
        marginBottom: 12,
        letterSpacing: 0.3,
    },
    amountCard: {
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    amountInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 2,
        borderBottomColor: '#667eea',
        paddingBottom: 12,
        marginBottom: 12,
    },
    currencySymbol: {
        fontSize: 28,
        fontWeight: '700',
        color: '#667eea',
        marginRight: 8,
    },
    amountInput: {
        flex: 1,
        fontSize: 32,
        fontWeight: '700',
        color: '#1A1A2E',
        padding: 0,
    },
    minAmount: {
        fontSize: 13,
        color: '#8F92A1',
        marginBottom: 20,
    },
    quickAmountContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    quickAmountButton: {
        width: '48%',
        borderWidth: 2,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        padding: 14,
        alignItems: 'center',
        marginBottom: 12,
        backgroundColor: 'white',
    },
    quickAmountButtonActive: {
        borderColor: '#667eea',
        backgroundColor: '#EEF2FF',
    },
    quickAmountText: {
        color: '#6B7280',
        fontWeight: '600',
        fontSize: 14,
    },
    quickAmountTextActive: {
        color: '#667eea',
        fontWeight: '700',
    },
    methodsCard: {
        backgroundColor: 'white',
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    methodItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    methodItemLast: {
        borderBottomWidth: 0,
    },
    methodItemActive: {
        backgroundColor: '#F8F9FD',
    },
    methodLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    methodIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    methodInfo: {
        flex: 1,
    },
    methodName: {
        fontWeight: '600',
        fontSize: 15,
        color: '#1A1A2E',
        marginBottom: 4,
    },
    methodNumber: {
        fontSize: 13,
        color: '#8F92A1',
        letterSpacing: 1,
    },
    radioButton: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#D1D5DB',
        justifyContent: 'center',
        alignItems: 'center',
    },
    radioButtonActive: {
        borderColor: '#667eea',
    },
    radioButtonInner: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#667eea',
    },
    addMethodButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 18,
        backgroundColor: '#F8F9FD',
    },
    addMethodIconContainer: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: '#EEF2FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    addMethodText: {
        color: '#667eea',
        fontWeight: '600',
        fontSize: 15,
    },
    noteContainer: {
        flexDirection: 'row',
        backgroundColor: '#FEF3C7',
        borderRadius: 12,
        padding: 16,
        marginHorizontal: 20,
        marginTop: 20,
    },
    noteIconContainer: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: 'white',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    noteText: {
        flex: 1,
        fontSize: 13,
        color: '#78716C',
        lineHeight: 20,
    },
    bottomContainer: {
        backgroundColor: 'white',
        paddingTop: 16,
        paddingBottom: 16,
        paddingHorizontal: 20,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 10,
    },
    bottomInfo: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
    },
    bottomLabel: {
        fontSize: 14,
        color: '#8F92A1',
        fontWeight: '500',
    },
    bottomAmount: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1A1A2E',
    },
    withdrawButton: {
        backgroundColor: '#667eea',
        borderRadius: 14,
        paddingVertical: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#667eea',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    withdrawButtonDisabled: {
        backgroundColor: '#D1D5DB',
        shadowOpacity: 0,
        elevation: 0,
    },
    withdrawButtonText: {
        color: 'white',
        fontWeight: '700',
        fontSize: 16,
        marginLeft: 8,
        letterSpacing: 0.5,
    },
});

export default WithdrawScreen;