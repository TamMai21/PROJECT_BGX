import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  TextInput,
  ScrollView,
  Alert
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const AddPaymentMethodScreen = ({ navigation }) => {
  const [methodType, setMethodType] = useState('bank');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [isDefault, setIsDefault] = useState(false);

  const handleAddMethod = () => {
    if (!bankName.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên ngân hàng');
      return;
    }

    if (!accountNumber.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập số tài khoản');
      return;
    }

    if (!accountName.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên chủ tài khoản');
      return;
    }

    Alert.alert(
      'Xác nhận',
      'Bạn có chắc muốn thêm phương thức thanh toán này?',
      [
        {
          text: 'Hủy',
          style: 'cancel',
        },
        {
          text: 'Thêm',
          onPress: () => {
            Alert.alert('Thành công', 'Đã thêm phương thức thanh toán mới', [
              {
                text: 'OK',
                onPress: () => navigation.goBack(),
              },
            ]);
          },
        },
      ]
    );
  };

  const MethodTypeCard = ({ type, icon, title, isActive, onPress }) => (
    <TouchableOpacity
      style={[styles.methodCard, isActive && styles.methodCardActive]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.methodIconContainer, isActive && styles.methodIconContainerActive]}>
        <MaterialIcons name={icon} size={28} color={isActive ? '#1565C0' : '#78909C'} />
      </View>
      <Text style={[styles.methodTitle, isActive && styles.methodTitleActive]}>
        {title}
      </Text>
      {isActive && (
        <View style={styles.checkBadge}>
          <MaterialIcons name="check-circle" size={20} color="#1565C0" />
        </View>
      )}
    </TouchableOpacity>
  );

  const InputField = ({ label, value, onChangeText, placeholder, keyboardType, icon }) => (
    <View style={styles.inputGroup}>
      <View style={styles.inputLabelRow}>
        <MaterialIcons name={icon} size={18} color="#1565C0" />
        <Text style={styles.inputLabel}>{label}</Text>
      </View>
      <View style={styles.inputWrapper}>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor="#B0BEC5"
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
        />
      </View>
    </View>
  );

  const isFormValid = bankName.trim() && accountNumber.trim() && accountName.trim();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Thêm phương thức thanh toán</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>
        <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section */}
        <View style={styles.heroSection}>
          <View style={styles.heroIcon}>
            <MaterialIcons name="payment" size={40} color="#1565C0" />
          </View>
          <Text style={styles.heroTitle}>Thêm phương thức mới</Text>
          <Text style={styles.heroSubtitle}>
            Chọn loại và điền thông tin để thêm phương thức thanh toán
          </Text>
        </View>

        {/* Method Type Selection */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="category" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Chọn loại phương thức</Text>
          </View>

          <View style={styles.methodGrid}>
            <MethodTypeCard
              type="bank"
              icon="account-balance"
              title="Ngân hàng"
              isActive={methodType === 'bank'}
              onPress={() => setMethodType('bank')}
            />
            <MethodTypeCard
              type="ewallet"
              icon="account-balance-wallet"
              title="Ví điện tử"
              isActive={methodType === 'ewallet'}
              onPress={() => setMethodType('ewallet')}
            />
          </View>
        </View>

        {/* Payment Information Form */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="info-outline" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>
              Thông tin {methodType === 'bank' ? 'ngân hàng' : 'ví điện tử'}
            </Text>
          </View>

          <InputField
            label={methodType === 'bank' ? 'Tên ngân hàng' : 'Tên ví điện tử'}
            value={bankName}
            onChangeText={setBankName}
            placeholder={methodType === 'bank' ? 'VD: VietinBank, BIDV, Vietcombank' : 'VD: MoMo, ZaloPay, VNPay'}
            icon={methodType === 'bank' ? 'account-balance' : 'account-balance-wallet'}
          />

          <InputField
            label={methodType === 'bank' ? 'Số tài khoản' : 'Số điện thoại'}
            value={accountNumber}
            onChangeText={setAccountNumber}
            placeholder={methodType === 'bank' ? 'Nhập số tài khoản' : 'Nhập số điện thoại'}
            keyboardType="numeric"
            icon={methodType === 'bank' ? 'credit-card' : 'phone'}
          />

          <InputField
            label={methodType === 'bank' ? 'Tên chủ tài khoản' : 'Tên chủ ví'}
            value={accountName}
            onChangeText={setAccountName}
            placeholder="Nhập họ tên chủ tài khoản"
            icon="person"
          />

          {/* Default Payment Toggle */}
          <TouchableOpacity
            style={styles.defaultToggle}
            onPress={() => setIsDefault(!isDefault)}
            activeOpacity={0.7}
          >
            <View style={styles.defaultToggleLeft}>
              <View style={[styles.defaultIconContainer, isDefault && styles.defaultIconContainerActive]}>
                <MaterialIcons name="star" size={20} color={isDefault ? '#FF9800' : '#B0BEC5'} />
              </View>
              <View style={styles.defaultToggleText}>
                <Text style={styles.defaultToggleTitle}>Phương thức mặc định</Text>
                <Text style={styles.defaultToggleSubtitle}>
                  Sử dụng làm phương thức thanh toán chính
                </Text>
              </View>
            </View>
            <View style={[styles.toggleSwitch, isDefault && styles.toggleSwitchActive]}>
              <View style={[styles.toggleThumb, isDefault && styles.toggleThumbActive]} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Security Notice */}
        <View style={styles.securityCard}>
          <View style={styles.securityIconContainer}>
            <MaterialIcons name="verified-user" size={28} color="#4CAF50" />
          </View>
          <View style={styles.securityContent}>
            <Text style={styles.securityTitle}>Bảo mật & An toàn</Text>
            <Text style={styles.securityText}>
              Thông tin thanh toán được mã hóa và bảo vệ theo tiêu chuẩn PCI DSS
            </Text>
          </View>
        </View>

        {/* Info Cards */}
        <View style={styles.infoCards}>
          <View style={styles.infoCard}>
            <MaterialIcons name="check-circle" size={20} color="#4CAF50" />
            <Text style={styles.infoCardText}>Xác thực 2 lớp</Text>
          </View>
          <View style={styles.infoCard}>
            <MaterialIcons name="lock" size={20} color="#4CAF50" />
            <Text style={styles.infoCardText}>Mã hóa SSL</Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.addButton, !isFormValid && styles.addButtonDisabled]}
          onPress={handleAddMethod}
          disabled={!isFormValid}
          activeOpacity={0.8}
        >
          <MaterialIcons name="add-circle" size={22} color="white" />
          <Text style={styles.addButtonText}>Thêm Phương Thức</Text>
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
  heroSection: {
    backgroundColor: 'white',
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  heroIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 14,
    color: '#78909C',
    textAlign: 'center',
    lineHeight: 20,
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
    marginBottom: 20,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#212121',
  },
  methodGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  methodCard: {
    flex: 1,
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E0E0E0',
    position: 'relative',
  },
  methodCardActive: {
    borderColor: '#1565C0',
    backgroundColor: '#E3F2FD',
  },
  methodIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  methodIconContainerActive: {
    backgroundColor: 'white',
  },
  methodTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#78909C',
  },
  methodTitleActive: {
    color: '#1565C0',
  },
  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#546E7A',
  },
  inputWrapper: {
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    backgroundColor: 'white',
  },
  input: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#212121',
    fontWeight: '500',
  },
  defaultToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAFAFA',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginTop: 8,
  },
  defaultToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  defaultIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  defaultIconContainerActive: {
    backgroundColor: '#FFF3E0',
  },
  defaultToggleText: {
    flex: 1,
  },
  defaultToggleTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 2,
  },
  defaultToggleSubtitle: {
    fontSize: 12,
    color: '#78909C',
  },
  toggleSwitch: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  toggleSwitchActive: {
    backgroundColor: '#1565C0',
  },
  toggleThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'white',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  toggleThumbActive: {
    alignSelf: 'flex-end',
  },
  securityCard: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 12,
    alignItems: 'center',
    gap: 16,
    elevation: 2,
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  securityIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  securityContent: {
    flex: 1,
  },
  securityTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 4,
  },
  securityText: {
    fontSize: 13,
    color: '#78909C',
    lineHeight: 18,
  },
  infoCards: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  infoCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 12,
    gap: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  infoCardText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#546E7A',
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
  addButton: {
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
  addButtonDisabled: {
    backgroundColor: '#BDBDBD',
    elevation: 0,
  },
  addButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default AddPaymentMethodScreen;