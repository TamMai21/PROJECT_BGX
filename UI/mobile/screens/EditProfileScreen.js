import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  StatusBar, TextInput, ScrollView, Image, Alert
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { updateCurrentUser } from '../services/userServices';
import Toast from 'react-native-toast-message';
import { fetchUserAccount } from '../redux/slice/userSlice';
import { SafeAreaView } from 'react-native-safe-area-context';
import FullScreenLoader from '../components/FullScreenLoader';

const EditProfileScreen = ({ navigation }) => {
  const user = useSelector(state => state.user);
  const userInfo = user.userData.userData || {};

  const [name, setName] = useState(userInfo.name || '');
  const [email, setEmail] = useState(userInfo.email || '');
  const [phoneNumber, setPhoneNumber] = useState(userInfo.phoneNumber || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const dispatch = useDispatch();

  const handleSave = async () => {
    const emailRegex = /^[a-zA-Z0-9._%+-]{5,}@gmail\.com$/;
    const phoneRegex = /^0\d{9}$/;
    const passwordRegex = /^.{7,}$/;
    
    if (!name.trim() || !email.trim() || !phoneNumber.trim() || !password.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ thông tin và xác minh bằng mật khẩu');
      Toast.show({
        type: 'error',
        text1: 'Vui lòng nhập đầy đủ thông tin và xác minh bằng mật khẩu',
      });
      return;
    }

    if (!emailRegex.test(email)) {
      Alert.alert('Lỗi', 'Email không hợp lệ. Vui lòng sử dụng định dạng @gmail.com');
      return;
    }

    if (!phoneRegex.test(phoneNumber)) {
      Alert.alert('Lỗi', 'Số điện thoại không hợp lệ');
      return;
    }

    if (!passwordRegex.test(password)) {
      Alert.alert('Lỗi', 'Mật khẩu cần từ 7 ký tự trở lên');
      return;
    }

    try {
      const updatedUser = {
        userCode: userInfo.userCode,
        email,
        phoneNumber,
        password,
      };

      setLoading(true);
      const res = await updateCurrentUser(updatedUser);
      if (res?.ok) {
        Alert.alert('Thành công', 'Cập nhật thành công.', [
          {
            text: 'OK',
            onPress: async () => {
              dispatch(fetchUserAccount());
            }
          }
        ]);
      } else {
        Alert.alert('Lỗi', res.message || 'Cập nhật thất bại');
      }
    } catch (err) {
      Alert.alert('Lỗi', 'Đã có lỗi xảy ra khi cập nhật');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const InputField = ({ label, value, onChangeText, icon, editable = true, placeholder, keyboardType, secureTextEntry, showToggle }) => (
    <View style={styles.inputGroup}>
      <View style={styles.inputLabelRow}>
        <MaterialIcons name={icon} size={18} color={editable ? '#1565C0' : '#B0BEC5'} />
        <Text style={[styles.inputLabel, !editable && styles.disabledLabel]}>{label}</Text>
        {!editable && (
          <View style={styles.lockedBadge}>
            <MaterialIcons name="lock-outline" size={12} color="#78909C" />
          </View>
        )}
      </View>
      <View style={styles.inputWrapper}>
        <TextInput
          style={[styles.input, !editable && styles.disabledInput]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#B0BEC5"
          editable={editable}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry && !showPassword}
        />
        {showToggle && (
          <TouchableOpacity
            style={styles.passwordToggle}
            onPress={() => setShowPassword(!showPassword)}
          >
            <Ionicons
              name={showPassword ? "eye-outline" : "eye-off-outline"}
              size={20}
              color="#78909C"
            />
          </TouchableOpacity>
        )}
        {editable && !showToggle && (
          <View style={styles.editIndicator}>
            <MaterialIcons name="edit" size={16} color="#1565C0" />
          </View>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FullScreenLoader visible={loading} message="Đang lưu thông tin..." />
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chỉnh sửa thông tin</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.container}>
        <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Avatar Section */}
        <View style={styles.avatarCard}>
          <View style={styles.avatarContainer}>
            {userInfo.avatarUrl ? (
              <Image source={{ uri: userInfo.avatarUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>{name?.charAt(0)?.toUpperCase() || 'U'}</Text>
              </View>
            )}
            <TouchableOpacity 
              style={styles.cameraButton}
              onPress={() => Alert.alert('Thông báo', 'Chức năng đang phát triển')}
            >
              <MaterialIcons name="camera-alt" size={18} color="white" />
            </TouchableOpacity>
          </View>
          <Text style={styles.userName}>{name || 'Người dùng'}</Text>
          <Text style={styles.userRole}>{userInfo.role || 'Thành viên'}</Text>
        </View>

        {/* Info Banner */}
        <View style={styles.infoBanner}>
          <MaterialIcons name="info-outline" size={20} color="#1565C0" />
          <Text style={styles.infoBannerText}>
            Các trường có khóa không thể chỉnh sửa
          </Text>
        </View>

        {/* Personal Information */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="person-outline" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Thông tin cá nhân</Text>
          </View>
          
          <InputField
            label="Mã người dùng"
            value={userInfo.userCode}
            icon="badge"
            editable={false}
          />

          <InputField
            label="Mã thẻ RFID giữ xe"
            value={userInfo.rfidCard || 'F464DE00'}
            icon="nfc"
            editable={false}
          />

          <InputField
            label="Họ và tên"
            value={name}
            icon="person"
            editable={false}
          />

          <InputField
            label="Giới tính"
            value={userInfo.gender === true || userInfo.gender === 'Nam' ? 'Nam' : 'Nữ'}
            icon="wc"
            editable={false}
          />

          <InputField
            label="Ngày sinh"
            value={formatDate(userInfo.dateOfBirth)}
            icon="cake"
            editable={false}
          />

          <InputField
            label="Địa chỉ"
            value={userInfo.address}
            icon="location-on"
            editable={false}
          />

          <InputField
            label="Chức vụ"
            value={userInfo.role}
            icon="work-outline"
            editable={false}
          />
        </View>

        {/* Contact Information */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="contact-mail" size={22} color="#1565C0" />
            <Text style={styles.sectionTitle}>Thông tin liên hệ</Text>
          </View>

          <InputField
            label="Email"
            value={email}
            onChangeText={setEmail}
            icon="email"
            placeholder="example@gmail.com"
            keyboardType="email-address"
          />

          <InputField
            label="Số điện thoại"
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            icon="phone"
            placeholder="0123456789"
            keyboardType="phone-pad"
          />
        </View>

        {/* Security Verification */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="verified-user" size={22} color="#F44336" />
            <Text style={styles.sectionTitle}>Xác minh bảo mật</Text>
          </View>

          <View style={styles.securityNotice}>
            <MaterialIcons name="warning" size={20} color="#F44336" />
            <Text style={styles.securityNoticeText}>
              Vui lòng nhập mật khẩu hiện tại để xác nhận thay đổi
            </Text>
          </View>

          <InputField
            label="Mật khẩu xác minh"
            value={password}
            onChangeText={setPassword}
            icon="lock"
            placeholder="Nhập mật khẩu của bạn"
            secureTextEntry={true}
            showToggle={true}
          />
        </View>

        {/* Helper Text */}
        <View style={styles.helperCard}>
          <Text style={styles.helperTitle}>💡 Lưu ý khi cập nhật</Text>
          <View style={styles.helperItem}>
            <Text style={styles.helperBullet}>•</Text>
            <Text style={styles.helperText}>Email phải có định dạng @gmail.com</Text>
          </View>
          <View style={styles.helperItem}>
            <Text style={styles.helperBullet}>•</Text>
            <Text style={styles.helperText}>Số điện thoại gồm 10 chữ số, bắt đầu bằng 0</Text>
          </View>
          <View style={styles.helperItem}>
            <Text style={styles.helperBullet}>•</Text>
            <Text style={styles.helperText}>Mật khẩu tối thiểu 7 ký tự</Text>
          </View>
        </View>
      </ScrollView>

      {/* Footer with Save Button */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.saveButton} 
          onPress={handleSave}
          activeOpacity={0.8}
        >
          <MaterialIcons name="check-circle" size={22} color="white" />
          <Text style={styles.saveButtonText}>Lưu Thay Đổi</Text>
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
  avatarCard: {
    backgroundColor: 'white',
    alignItems: 'center',
    paddingVertical: 32,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#E3F2FD',
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#1565C0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#E3F2FD',
  },
  avatarText: {
    color: 'white',
    fontSize: 40,
    fontWeight: '700',
  },
  cameraButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1565C0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
    elevation: 4,
    shadowColor: '#1565C0',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 4,
  },
  userRole: {
    fontSize: 14,
    color: '#78909C',
    fontWeight: '500',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 10,
    gap: 10,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 13,
    color: '#0D47A1',
    fontWeight: '500',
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
  disabledLabel: {
    color: '#B0BEC5',
  },
  lockedBadge: {
    marginLeft: 4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    backgroundColor: 'white',
  },
  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#212121',
    fontWeight: '500',
  },
  disabledInput: {
    backgroundColor: '#FAFAFA',
    color: '#9E9E9E',
  },
  editIndicator: {
    paddingHorizontal: 12,
  },
  passwordToggle: {
    paddingHorizontal: 12,
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  securityNoticeText: {
    flex: 1,
    fontSize: 13,
    color: '#C62828',
    fontWeight: '500',
  },
  helperCard: {
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  helperTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 12,
  },
  helperItem: {
    flexDirection: 'row',
    marginBottom: 8,
    gap: 8,
  },
  helperBullet: {
    fontSize: 14,
    color: '#1565C0',
    fontWeight: '700',
  },
  helperText: {
    flex: 1,
    fontSize: 13,
    color: '#546E7A',
    lineHeight: 18,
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
  saveButton: {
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
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default EditProfileScreen