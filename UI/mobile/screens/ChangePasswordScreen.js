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

import { updatePasswordUser } from '../services/userServices';
import { useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import FullScreenLoader from '../components/FullScreenLoader';

const ChangePasswordScreen = ({ navigation, route }) => {
  const user = useSelector(state => state.user);
  const userInfo = user.userData.userData || {};

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async () => {
    const regexPwd = /^[\s\S]{7,16}$/;
    const userCode = userInfo.userCode || '';

    if (!oldPassword.trim()) {
      Alert.alert('Thông báo', 'Vui lòng nhập mật khẩu cũ');
      return;
    }

    if (!newPassword.trim()) {
      Alert.alert('Thông báo', 'Vui lòng nhập mật khẩu mới');
      return;
    }

    if (!regexPwd.test(newPassword)) {
      Alert.alert('Thông báo', 'Mật khẩu mới phải từ 7 đến 16 ký tự');
      return;
    }

    if (!confirmPassword.trim()) {
      Alert.alert('Thông báo', 'Vui lòng xác nhận mật khẩu mới');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Thông báo', 'Mật khẩu xác nhận không khớp');
      return;
    }

    if (oldPassword === newPassword) {
      Alert.alert('Thông báo', 'Mật khẩu mới không được trùng mật khẩu cũ');
      return;
    }

    try {
      setLoading(true);
      const response = await updatePasswordUser({ userCode, oldPassword, password: newPassword });
      if (response?.ok) {
        Alert.alert('Thành công', response.message, [
          { text: 'Đăng nhập', onPress: () => navigation.navigate('Login') }
        ]);
      } else {
        Alert.alert('Lỗi', response?.message || 'Đã xảy ra lỗi, vui lòng thử lại');
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể kết nối máy chủ');
    } finally {
      setLoading(false);
    }
  };

  const PasswordInput = ({ 
    label, 
    value, 
    onChangeText, 
    placeholder, 
    showPassword, 
    toggleShowPassword,
    icon,
    fieldName
  }) => (
    <View style={styles.inputWrapper}>
      <View style={styles.inputLabelContainer}>
        <MaterialIcons name={icon} size={20} color="#1565C0" />
        <Text style={styles.inputLabel}>{label}</Text>
      </View>
      <View style={[
        styles.inputBox,
        focusedField === fieldName && styles.inputBoxFocused
      ]}>
        <TextInput
          style={styles.textInput}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#B0BEC5"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          onFocus={() => setFocusedField(fieldName)}
          onBlur={() => setFocusedField(null)}
        />
        <TouchableOpacity
          style={styles.passwordToggle}
          onPress={toggleShowPassword}
        >
          <Ionicons
            name={showPassword ? "eye-outline" : "eye-off-outline"}
            size={22}
            color="#78909C"
          />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FullScreenLoader visible={loading} message="Đang cập nhật mật khẩu..." />
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Thay đổi mật khẩu</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>
        <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.infoIconContainer}>
            <MaterialIcons name="info-outline" size={24} color="#1565C0" />
          </View>
          <Text style={styles.infoText}>
            Mật khẩu phải có từ 7 ký tự trở lên và không trùng với mật khẩu cũ
          </Text>
        </View>

        {/* Main Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardIconContainer}>
              <MaterialIcons name="vpn-key" size={32} color="#1565C0" />
            </View>
            <Text style={styles.cardTitle}>Thiết lập mật khẩu mới</Text>
            <Text style={styles.cardDescription}>
              Bảo mật tài khoản của bạn với mật khẩu mạnh
            </Text>
          </View>

          {/* Password Inputs */}
          <View style={styles.inputsContainer}>
            <PasswordInput
              label="Mật khẩu hiện tại"
              value={oldPassword}
              onChangeText={setOldPassword}
              placeholder="Nhập mật khẩu cũ của bạn"
              showPassword={showOldPassword}
              toggleShowPassword={() => setShowOldPassword(!showOldPassword)}
              icon="lock-outline"
              fieldName="old"
            />

            <View style={styles.divider} />

            <PasswordInput
              label="Mật khẩu mới"
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Nhập mật khẩu mới (7 ký tự trở lên)"
              showPassword={showNewPassword}
              toggleShowPassword={() => setShowNewPassword(!showNewPassword)}
              icon="lock"
              fieldName="new"
            />

            <PasswordInput
              label="Xác nhận mật khẩu"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Nhập lại mật khẩu mới"
              showPassword={showConfirmPassword}
              toggleShowPassword={() => setShowConfirmPassword(!showConfirmPassword)}
              icon="lock"
              fieldName="confirm"
            />
          </View>

          {/* Password Strength Indicator */}
          {newPassword.length > 0 && (
            <View style={styles.strengthContainer}>
              <Text style={styles.strengthLabel}>Độ mạnh mật khẩu:</Text>
              <View style={styles.strengthBars}>
                <View style={[
                  styles.strengthBar,
                  newPassword.length >= 7 && styles.strengthBarActive
                ]} />
                <View style={[
                  styles.strengthBar,
                  newPassword.length >= 10 && styles.strengthBarActive
                ]} />
                <View style={[
                  styles.strengthBar,
                  newPassword.length >= 13 && styles.strengthBarActive
                ]} />
              </View>
            </View>
          )}

          {/* Submit Button */}
          <TouchableOpacity
            style={styles.changeButton}
            onPress={handleChangePassword}
            activeOpacity={0.8}
          >
            <View style={styles.buttonGradient}>
              <MaterialIcons name="check-circle" size={24} color="white" />
              <Text style={styles.changeButtonText}>Xác Nhận Thay Đổi</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Security Tips */}
        <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>💡 Gợi ý bảo mật</Text>
          <View style={styles.tipItem}>
            <MaterialIcons name="check-circle" size={16} color="#4CAF50" />
            <Text style={styles.tipText}>Sử dụng kết hợp chữ và số</Text>
          </View>
          <View style={styles.tipItem}>
            <MaterialIcons name="check-circle" size={16} color="#4CAF50" />
            <Text style={styles.tipText}>Không chia sẻ mật khẩu với người khác</Text>
          </View>
          <View style={styles.tipItem}>
            <MaterialIcons name="check-circle" size={16} color="#4CAF50" />
            <Text style={styles.tipText}>Thay đổi mật khẩu định kỳ</Text>
          </View>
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
    padding: 16,
  },
  infoCard: {
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#1565C0',
  },
  infoIconContainer: {
    marginRight: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#0D47A1',
    lineHeight: 18,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  cardHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  cardIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 8,
    textAlign: 'center',
  },
  cardDescription: {
    fontSize: 14,
    color: '#78909C',
    textAlign: 'center',
    lineHeight: 20,
  },
  inputsContainer: {
    marginBottom: 24,
  },
  inputWrapper: {
    marginBottom: 20,
  },
  inputLabelContainer: {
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
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FAFAFA',
    height: 52,
  },
  inputBoxFocused: {
    borderColor: '#1565C0',
    backgroundColor: 'white',
    elevation: 2,
    shadowColor: '#1565C0',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: '#212121',
    fontWeight: '500',
  },
  passwordToggle: {
    padding: 4,
    marginLeft: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#ECEFF1',
    marginVertical: 8,
  },
  strengthContainer: {
    marginBottom: 24,
    paddingTop: 8,
  },
  strengthLabel: {
    fontSize: 13,
    color: '#78909C',
    marginBottom: 8,
    fontWeight: '500',
  },
  strengthBars: {
    flexDirection: 'row',
    gap: 8,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
  },
  strengthBarActive: {
    backgroundColor: '#4CAF50',
  },
  changeButton: {
    backgroundColor: '#1565C0',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#1565C0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  changeButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    letterSpacing: 0.5,
  },
  tipsCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 16,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
  },
  tipText: {
    fontSize: 14,
    color: '#546E7A',
    flex: 1,
  },
});

export default ChangePasswordScreen;