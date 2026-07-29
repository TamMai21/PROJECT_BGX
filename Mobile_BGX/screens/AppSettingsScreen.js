import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Switch,
  ScrollView,
  Alert
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const AppSettingsScreen = ({ navigation }) => {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [locationEnabled, setLocationEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [language, setLanguage] = useState('Tiếng Việt');

  const handleClearCache = () => {
    Alert.alert(
      'Xác nhận',
      'Bạn có chắc muốn xóa bộ nhớ đệm?',
      [
        {
          text: 'Hủy',
          style: 'cancel',
        },
        {
          text: 'Xóa',
          onPress: () => {
            Alert.alert('Thành công', 'Đã xóa bộ nhớ đệm');
          },
        },
      ]
    );
  };

  const handleLanguageChange = () => {
    Alert.alert(
      'Chọn ngôn ngữ',
      'Chọn ngôn ngữ hiển thị cho ứng dụng',
      [
        {
          text: 'Tiếng Việt',
          onPress: () => setLanguage('Tiếng Việt'),
        },
        {
          text: 'English',
          onPress: () => setLanguage('English'),
        },
        {
          text: 'Hủy',
          style: 'cancel',
        },
      ]
    );
  };

  const SettingItem = ({ icon, title, description, value, onPress, showChevron, iconColor, iconBg }) => (
    <TouchableOpacity
      style={styles.settingItem}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={[styles.settingIconContainer, { backgroundColor: iconBg || '#E3F2FD' }]}>
        <MaterialIcons name={icon} size={22} color={iconColor || '#1565C0'} />
      </View>
      <View style={styles.settingInfo}>
        <Text style={styles.settingTitle}>{title}</Text>
        {description && <Text style={styles.settingDesc}>{description}</Text>}
        {value && <Text style={styles.settingValue}>{value}</Text>}
      </View>
      {showChevron && (
        <MaterialIcons name="chevron-right" size={24} color="#BDBDBD" />
      )}
    </TouchableOpacity>
  );

  const SettingToggle = ({ icon, title, description, value, onValueChange, iconColor, iconBg }) => (
    <View style={styles.settingItem}>
      <View style={[styles.settingIconContainer, { backgroundColor: iconBg || '#E3F2FD' }]}>
        <MaterialIcons name={icon} size={22} color={iconColor || '#1565C0'} />
      </View>
      <View style={styles.settingInfo}>
        <Text style={styles.settingTitle}>{title}</Text>
        {description && <Text style={styles.settingDesc}>{description}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#E0E0E0', true: '#BBDEFB' }}
        thumbColor={value ? '#1565C0' : '#F5F5F5'}
        ios_backgroundColor="#E0E0E0"
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cài đặt</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>
        <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* General Settings */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="settings" size={20} color="#1565C0" />
            <Text style={styles.sectionTitle}>Cài đặt chung</Text>
          </View>
          
          <View style={styles.settingsCard}>
            <SettingItem
              icon="language"
              title="Ngôn ngữ"
              value={language}
              onPress={handleLanguageChange}
              showChevron
              iconColor="#1565C0"
            />

            <View style={styles.divider} />

            <SettingToggle
              icon="dark-mode"
              title="Chế độ tối"
              description="Thay đổi giao diện sang chế độ tối"
              value={darkModeEnabled}
              onValueChange={setDarkModeEnabled}
              iconColor="#424242"
              iconBg="#F5F5F5"
            />
          </View>
        </View>

        {/* Notifications */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="notifications" size={20} color="#FF9800" />
            <Text style={styles.sectionTitle}>Thông báo</Text>
          </View>
          
          <View style={styles.settingsCard}>
            <SettingToggle
              icon="notifications-active"
              title="Thông báo đẩy"
              description="Nhận thông báo từ ứng dụng"
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              iconColor="#FF9800"
              iconBg="#FFF3E0"
            />
          </View>
        </View>

        {/* Privacy & Security */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="security" size={20} color="#4CAF50" />
            <Text style={styles.sectionTitle}>Quyền riêng tư & Bảo mật</Text>
          </View>
          
          <View style={styles.settingsCard}>
            <SettingToggle
              icon="location-on"
              title="Vị trí"
              description="Cho phép ứng dụng truy cập vị trí"
              value={locationEnabled}
              onValueChange={setLocationEnabled}
              iconColor="#4CAF50"
              iconBg="#E8F5E9"
            />

            <View style={styles.divider} />

            <SettingToggle
              icon="fingerprint"
              title="Xác thực sinh trắc học"
              description="Đăng nhập bằng vân tay hoặc khuôn mặt"
              value={biometricEnabled}
              onValueChange={setBiometricEnabled}
              iconColor="#9C27B0"
              iconBg="#F3E5F5"
            />
          </View>
        </View>

        {/* Data Management */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="storage" size={20} color="#2196F3" />
            <Text style={styles.sectionTitle}>Quản lý dữ liệu</Text>
          </View>
          
          <View style={styles.settingsCard}>
            <SettingItem
              icon="delete-outline"
              title="Xóa bộ nhớ đệm"
              description="Xóa dữ liệu tạm thời của ứng dụng"
              onPress={handleClearCache}
              iconColor="#F44336"
              iconBg="#FFEBEE"
            />
          </View>
        </View>

        {/* App Info */}
        <View style={styles.infoCard}>
          <View style={styles.infoIconContainer}>
            <MaterialIcons name="info-outline" size={24} color="#78909C" />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Phiên bản ứng dụng</Text>
            <Text style={styles.infoVersion}>v1.0.0 (Build 100)</Text>
          </View>
        </View>

        {/* Helper Text */}
        <View style={styles.helperCard}>
          <Text style={styles.helperText}>
            Các cài đặt này sẽ được lưu trên thiết bị của bạn và áp dụng cho phiên sử dụng hiện tại.
          </Text>
        </View>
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
  section: {
    paddingTop: 12,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#546E7A',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingsCard: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  settingIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingInfo: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 2,
  },
  settingDesc: {
    fontSize: 13,
    color: '#78909C',
    lineHeight: 18,
  },
  settingValue: {
    fontSize: 13,
    color: '#1565C0',
    marginTop: 2,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#F5F5F5',
    marginLeft: 72,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    gap: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  infoIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#ECEFF1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    color: '#78909C',
    marginBottom: 2,
  },
  infoVersion: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
  },
  helperCard: {
    backgroundColor: '#FAFAFA',
    marginHorizontal: 16,
    marginBottom: 24,
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  helperText: {
    fontSize: 13,
    color: '#78909C',
    lineHeight: 18,
    textAlign: 'center',
  },
});

export default AppSettingsScreen;