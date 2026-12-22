import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  TextInput,
  Alert,
} from 'react-native';
import { MaterialIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';

const PAYMENT_PACKAGES = {
  parking: [
    { id: 'parking-day', name: 'Gói ngày', price: 10000, description: 'Đỗ xe trong 24 giờ', icon: 'today' },
    { id: 'parking-week', name: 'Gói tuần', price: 50000, description: 'Đỗ xe trong 7 ngày', icon: 'date-range' },
    { id: 'parking-month', name: 'Gói tháng', price: 150000, description: 'Đỗ xe trong 30 ngày', icon: 'calendar-month' },
  ],
  membership: [
    { id: 'student-basic', name: 'Gói tiết kiệm (30 ngày)', price: 60000, description: 'Tiết kiệm 60k so với vé lượt 4k/ngày', icon: 'workspace-premium' },
    { id: 'student-premium', name: 'Gói nâng cấp (90 ngày)', price: 160000, description: 'Tiết kiệm 200k so với vé lượt 4k/ngày', icon: 'workspace-premium' },
    { id: 'student-vip', name: 'Gói siêu cấp (180 ngày)', price: 300000, description: 'Tiết kiệm 420k so với vé lượt 4k/ngày', icon: 'workspace-premium' },
    { id: 'teacher-vip', name: 'Gói VIP toàn niên (365 ngày)', price: 460000, description: 'Tiết kiệm 1tr so với vé lượt 4k/ngày', icon: 'workspace-premium' },
  ],
  general: [
    { id: 'general-small', name: 'Thanh toán nhỏ', price: 50000, description: 'Dịch vụ nhỏ', icon: 'payments' },
    { id: 'general-medium', name: 'Thanh toán vừa', price: 100000, description: 'Dịch vụ vừa', icon: 'payments' },
    { id: 'general-large', name: 'Thanh toán lớn', price: 200000, description: 'Dịch vụ lớn', icon: 'payments' },
  ]
};

const PaymentScreen = ({ navigation, route }) => {
  const user = useSelector(state => state.user);
  const userInfo = user.userData.userData || { balance: 0 };
  
  const initialType = route.params?.type || 'membership';
  const [paymentType, setPaymentType] = useState(initialType);
  const [note, setNote] = useState(route.params?.description || '');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(null);

  const paymentPackages = PAYMENT_PACKAGES;

  const [selectedPackage, setSelectedPackage] = useState(() => {
    const pkgId = route.params?.packageId;
    if (pkgId && PAYMENT_PACKAGES[initialType]) {
      return PAYMENT_PACKAGES[initialType].find(p => p.id === pkgId) || null;
    }
    return null;
  });

  const [amount, setAmount] = useState(() => {
    const pkgId = route.params?.packageId;
    if (pkgId && PAYMENT_PACKAGES[initialType]) {
      const found = PAYMENT_PACKAGES[initialType].find(p => p.id === pkgId);
      if (found) return found.price.toString();
    }
    return '';
  });

  const walletBalance = userInfo.balance;

  const paymentMethods = [
    {
      id: 1,
      type: 'wallet',
      name: 'Ví điện tử',
      balance: walletBalance,
      icon: 'account-balance-wallet',
      color: '#1565C0',
      isDefault: true
    },
    {
      id: 2,
      type: 'bank',
      name: 'VietinBank',
      number: '•••• 5678',
      icon: 'credit-card',
      color: '#F44336',
      isDefault: false
    }
  ];

  useEffect(() => {
    if (!selectedPaymentMethod && paymentMethods.length > 0) {
      setSelectedPaymentMethod(paymentMethods.find(m => m.isDefault) || paymentMethods[0]);
    }
  }, []);

  useEffect(() => {
    if (selectedPackage) {
      setAmount(selectedPackage.price.toString());
      setNote(selectedPackage.description);
    } else {
      setAmount('');
    }
  }, [selectedPackage]);

  const formatCurrency = (value) => {
    if (!value || parseInt(value) <= 0) return '0đ';
    return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + 'đ';
  };

  const handlePayment = () => {
    if (!selectedPackage && (!amount || parseInt(amount) <= 0)) {
      Alert.alert('Chưa chọn gói', 'Vui lòng chọn 1 gói dịch vụ trước khi thanh toán.');
      return;
    }
    if (!amount || parseInt(amount) < 1000) {
      Alert.alert('Lỗi', 'Vui lòng chọn gói có số tiền hợp lệ.');
      return;
    }
    if (selectedPaymentMethod?.type === 'wallet' && parseInt(amount) > walletBalance) {
      Alert.alert('Lỗi', 'Số dư ví không đủ để thực hiện thanh toán.');
      return;
    }
    Alert.alert('Xác nhận', `Thanh toán ${formatCurrency(amount)}?`, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xác nhận', onPress: () => {
        navigation.navigate('PaymentSuccess', {
          amount: parseInt(amount),
          description: note || selectedPackage?.description || route.params?.description,
          packageId: selectedPackage?.id || route.params?.packageId,
          packageName: selectedPackage?.name || route.params?.packageName,
          type: route.params?.type || paymentType
        });
      }}
    ]);
  };

  const TypeCard = ({ type, icon, name, desc, iconBg, iconColor }) => (
    <TouchableOpacity
      style={[styles.typeCard, paymentType === type && styles.typeCardActive]}
      onPress={() => { setPaymentType(type); setSelectedPackage(null); }}
      activeOpacity={0.7}
    >
      <View style={[styles.typeIconContainer, { backgroundColor: iconBg }]}>
        {typeof icon === 'string' && icon.includes('parking') ? (
          <FontAwesome5 name="parking" size={22} color={iconColor} />
        ) : (
          <MaterialIcons name={icon} size={22} color={iconColor} />
        )}
      </View>
      <View style={styles.typeContent}>
        <Text style={styles.typeName}>{name}</Text>
        <Text style={styles.typeDesc}>{desc}</Text>
      </View>
      {paymentType === type && (
        <MaterialIcons name="check-circle" size={20} color="#4CAF50" />
      )}
    </TouchableOpacity>
  );

  const PackageCard = ({ pkg }) => {
    const isSelected = selectedPackage?.id === pkg.id;
    return (
      <TouchableOpacity
        style={[styles.packageCard, isSelected && styles.packageCardActive]}
        onPress={() => setSelectedPackage(pkg)}
        activeOpacity={0.7}
      >
        <View style={styles.packageLeft}>
          <View style={[styles.packageIconContainer, isSelected && styles.packageIconContainerActive]}>
            <MaterialIcons name={pkg.icon} size={24} color={isSelected ? '#1565C0' : '#78909C'} />
          </View>
          <View style={styles.packageInfo}>
            <Text style={[styles.packageName, isSelected && styles.packageNameActive]}>
              {pkg.name}
            </Text>
            <Text style={styles.packageDesc}>{pkg.description}</Text>
          </View>
        </View>
        <View style={styles.packageRight}>
          <Text style={[styles.packagePrice, isSelected && styles.packagePriceActive]}>
            {formatCurrency(pkg.price)}
          </Text>
          {isSelected && <MaterialIcons name="check-circle" size={20} color="#4CAF50" />}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Thanh toán</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Balance Card */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceIconContainer}>
            <MaterialIcons name="account-balance-wallet" size={28} color="#1565C0" />
          </View>
          <View style={styles.balanceContent}>
            <Text style={styles.balanceLabel}>Số dư khả dụng</Text>
            <Text style={styles.balanceAmount}>{formatCurrency(walletBalance)}</Text>
          </View>
        </View>

        {/* Payment Type */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="category" size={20} color="#1565C0" />
            <Text style={styles.sectionTitle}>Loại thanh toán</Text>
          </View>
          <TypeCard type="general" icon="payment" name="Thanh toán chung" desc="Dịch vụ chung" iconBg="#E3F2FD" iconColor="#1565C0" />
          <TypeCard type="parking" icon="parking" name="Đỗ xe" desc="Phí đỗ xe" iconBg="#E8F5E9" iconColor="#4CAF50" />
          <TypeCard type="membership" icon="card-membership" name="Gói thành viên" desc="Ưu đãi đặc biệt" iconBg="#FFF3E0" iconColor="#FF9800" />
        </View>

        {/* Packages */}
        {paymentPackages[paymentType] && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialIcons name="redeem" size={20} color="#1565C0" />
              <Text style={styles.sectionTitle}>Chọn gói</Text>
            </View>
            {paymentPackages[paymentType].map(pkg => (
              <PackageCard key={pkg.id} pkg={pkg} />
            ))}
          </View>
        )}

        {/* Amount Input */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="attach-money" size={20} color="#1565C0" />
            <Text style={styles.sectionTitle}>Số tiền</Text>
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
        </View>

        {/* Payment Method */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="payment" size={20} color="#1565C0" />
            <Text style={styles.sectionTitle}>Phương thức</Text>
          </View>
          {paymentMethods.map(method => (
            <TouchableOpacity
              key={method.id}
              style={[styles.methodCard, selectedPaymentMethod?.id === method.id && styles.methodCardActive]}
              onPress={() => setSelectedPaymentMethod(method)}
              activeOpacity={0.7}
            >
              <View style={[styles.methodIconContainer, { backgroundColor: `${method.color}15` }]}>
                <View style={[styles.methodIcon, { backgroundColor: method.color }]}>
                  <MaterialIcons name={method.icon} size={20} color="white" />
                </View>
              </View>
              <View style={styles.methodInfo}>
                <Text style={styles.methodName}>{method.name}</Text>
                <Text style={styles.methodDetails}>
                  {method.type === 'wallet' ? `Số dư: ${formatCurrency(method.balance)}` : method.number}
                </Text>
              </View>
              {selectedPaymentMethod?.id === method.id && (
                <MaterialIcons name="check-circle" size={20} color="#4CAF50" />
              )}
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.addMethodButton} onPress={() => navigation.navigate('AddPaymentMethod')}>
            <MaterialIcons name="add-circle-outline" size={20} color="#1565C0" />
            <Text style={styles.addMethodText}>Thêm phương thức</Text>
          </TouchableOpacity>
        </View>

        {/* Note */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="note" size={20} color="#1565C0" />
            <Text style={styles.sectionTitle}>Ghi chú</Text>
          </View>
          <TextInput
            style={styles.noteInput}
            placeholder="Nhập ghi chú (không bắt buộc)"
            placeholderTextColor="#B0BEC5"
            multiline
            value={note}
            onChangeText={setNote}
          />
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Tổng thanh toán</Text>
          <Text style={styles.summaryAmount}>{formatCurrency(amount)}</Text>
        </View>
        <TouchableOpacity
          style={[styles.payButton, (!amount || !selectedPaymentMethod) && styles.payButtonDisabled]}
          onPress={handlePayment}
          disabled={!amount || !selectedPaymentMethod}
          activeOpacity={0.8}
        >
          <MaterialIcons name="check-circle" size={22} color="white" />
          <Text style={styles.payButtonText}>Xác Nhận Thanh Toán</Text>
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
  balanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    gap: 16,
  },
  balanceIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceContent: {
    flex: 1,
  },
  balanceLabel: {
    fontSize: 13,
    color: '#78909C',
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1565C0',
  },
  section: {
    backgroundColor: 'white',
    marginBottom: 16,
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#546E7A',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  typeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  typeCardActive: {
    borderColor: '#4CAF50',
    backgroundColor: '#F1F8F4',
  },
  typeIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  typeContent: {
    flex: 1,
  },
  typeName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 2,
  },
  typeDesc: {
    fontSize: 12,
    color: '#78909C',
  },
  packageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  packageCardActive: {
    borderColor: '#4CAF50',
    backgroundColor: '#F1F8F4',
  },
  packageLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  packageIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  packageIconContainerActive: {
    backgroundColor: '#E3F2FD',
  },
  packageInfo: {
    flex: 1,
  },
  packageName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 2,
  },
  packageNameActive: {
    color: '#1565C0',
  },
  packageDesc: {
    fontSize: 12,
    color: '#78909C',
  },
  packageRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  packagePrice: {
    fontSize: 15,
    fontWeight: '700',
    color: '#212121',
  },
  packagePriceActive: {
    color: '#1565C0',
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingHorizontal: 16,
    backgroundColor: '#FAFAFA',
  },
  amountInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: '#212121',
    paddingVertical: 12,
  },
  amountCurrency: {
    fontSize: 20,
    fontWeight: '700',
    color: '#78909C',
  },
  amountDisplay: {
    fontSize: 14,
    color: '#1565C0',
    marginTop: 8,
    fontWeight: '600',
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
  methodDetails: {
    fontSize: 12,
    color: '#78909C',
  },
  addMethodButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    gap: 6,
  },
  addMethodText: {
    fontSize: 14,
    color: '#1565C0',
    fontWeight: '600',
  },
  noteInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: '#212121',
    height: 80,
    textAlignVertical: 'top',
    backgroundColor: '#FAFAFA',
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
  payButton: {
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
  payButtonDisabled: {
    backgroundColor: '#BDBDBD',
    elevation: 0,
  },
  payButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default PaymentScreen;