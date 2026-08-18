import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Switch,
  Alert,
  ScrollView
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const WalletSettingsScreen = ({ navigation }) => {
  const [autoRecharge, setAutoRecharge] = useState(false);
  const [transactionNotifications, setTransactionNotifications] = useState(true);
  const [lowBalanceAlert, setLowBalanceAlert] = useState(true);
  const [biometricAuth, setBiometricAuth] = useState(false);

  const handleLogout = () => {
    Alert.alert(
      'Xác nhận đăng xuất',
      'Bạn có chắc muốn đăng xuất khỏi ví?',
      [
        {
          text: 'Hủy',
          style: 'cancel',
        },
        {
          text: 'Đăng xuất',
          style: 'destructive',
          onPress: () => {
            navigation.navigate('Login');
          },
        },
      ]
    );
  };

  const SettingItem = ({ icon, iconColor, title, description, type, value, onPress, onValueChange, showBorder = true }) => {
    const content = (
      <>
        <View style={styles.settingLeft}>
          <View style={[styles.settingIconContainer, { backgroundColor: iconColor + '15' }]}>
            <MaterialIcons name={icon} size={22} color={iconColor} />
          </View>
          <View style={styles.settingTextContainer}>
            <Text style={styles.settingTitle}>{title}</Text>
            <Text style={styles.settingDescription}>{description}</Text>
          </View>
        </View>
        {type === 'switch' ? (
          <Switch
            trackColor={{ false: '#E5E7EB', true: iconColor + '40' }}
            thumbColor={value ? iconColor : '#9CA3AF'}
            ios_backgroundColor="#E5E7EB"
            onValueChange={onValueChange}
            value={value}
          />
        ) : (
          <MaterialIcons name="chevron-right" size={24} color="#9CA3AF" />
        )}
      </>
    );

    const itemStyle = [
      styles.settingItem,
      !showBorder && styles.settingItemNoBorder
    ];

    return type === 'switch' ? (
      <View style={itemStyle}>
        {content}
      </View>
    ) : (
      <TouchableOpacity 
        style={itemStyle}
        onPress={onPress}
        activeOpacity={0.7}
      >
        {content}
      </TouchableOpacity>
    );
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
        <Text style={styles.headerTitle}>Cài đặt ví</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.container}>
        <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Payment Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cài đặt thanh toán</Text>
          <View style={styles.card}>
            <SettingItem
              icon="autorenew"
              iconColor="#667eea"
              title="Tự động nạp tiền"
              description="Tự động nạp tiền khi số dư dưới 50.000đ"
              type="switch"
              value={autoRecharge}
              onValueChange={setAutoRecharge}
            />
            <SettingItem
              icon="credit-card"
              iconColor="#4facfe"
              title="Phương thức thanh toán"
              description="Quản lý thẻ và tài khoản ngân hàng"
              type="navigate"
              onPress={() => navigation.navigate('PaymentMethods')}
              showBorder={false}
            />
          </View>
        </View>

        {/* Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Thông báo</Text>
          <View style={styles.card}>
            <SettingItem
              icon="notifications"
              iconColor="#f093fb"
              title="Thông báo giao dịch"
              description="Nhận thông báo khi có giao dịch mới"
              type="switch"
              value={transactionNotifications}
              onValueChange={setTransactionNotifications}
            />
            <SettingItem
              icon="warning"
              iconColor="#fa709a"
              title="Cảnh báo số dư thấp"
              description="Nhận thông báo khi số dư dưới 50.000đ"
              type="switch"
              value={lowBalanceAlert}
              onValueChange={setLowBalanceAlert}
              showBorder={false}
            />
          </View>
        </View>

        {/* Security */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bảo mật</Text>
          <View style={styles.card}>
            <SettingItem
              icon="fingerprint"
              iconColor="#56ab2f"
              title="Xác thực sinh trắc học"
              description="Sử dụng vân tay hoặc Face ID để xác thực"
              type="switch"
              value={biometricAuth}
              onValueChange={setBiometricAuth}
            />
            <SettingItem
              icon="lock"
              iconColor="#764ba2"
              title="Đổi mã PIN"
              description="Thay đổi mã PIN bảo mật"
              type="navigate"
              onPress={() => navigation.navigate('ChangePin')}
              showBorder={false}
            />
          </View>
        </View>

        {/* Additional Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Khác</Text>
          <View style={styles.card}>
            <SettingItem
              icon="history"
              iconColor="#4facfe"
              title="Lịch sử giao dịch"
              description="Xem tất cả giao dịch đã thực hiện"
              type="navigate"
              onPress={() => navigation.navigate('TransactionHistory')}
            />
            <SettingItem
              icon="help-outline"
              iconColor="#fee140"
              title="Trợ giúp & Hỗ trợ"
              description="Câu hỏi thường gặp và liên hệ hỗ trợ"
              type="navigate"
              onPress={() => navigation.navigate('Help')}
            />
            <SettingItem
              icon="info-outline"
              iconColor="#9CA3AF"
              title="Về ứng dụng"
              description="Phiên bản 1.0.0"
              type="navigate"
              onPress={() => navigation.navigate('About')}
              showBorder={false}
            />
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity 
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <View style={styles.logoutIconContainer}>
            <MaterialIcons name="exit-to-app" size={22} color="#f5576c" />
          </View>
          <Text style={styles.logoutButtonText}>Đăng xuất khỏi ví</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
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
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  settingItemNoBorder: {
    borderBottomWidth: 0,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  settingIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1A1A2E',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 13,
    color: '#8F92A1',
    lineHeight: 18,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 18,
    marginHorizontal: 20,
    marginTop: 32,
    shadowColor: '#f5576c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  logoutIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  logoutButtonText: {
    color: '#f5576c',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});

export default WalletSettingsScreen;