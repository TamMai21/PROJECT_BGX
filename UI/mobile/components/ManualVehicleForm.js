import React, { useState } from 'react';
import { View, Text, TextInput, Image, Pressable, StyleSheet, Alert, ActivityIndicator, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import { handdleRegisterVehicle } from '../services/userServices';

export default function ManualVehicleForm({ data, setData }) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const user = useSelector((state) => state.user);
  const navigation = useNavigation();

  const onChange = (key, value) => setData((prev) => ({ ...prev, [key]: value }));

  const pickImage = async (field) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Quyền truy cập ảnh bị từ chối');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
    });
    if (!res.canceled) {
      const a = res.assets[0];
      setData((prev) => ({
        ...prev,
        [field]: a.uri,
        [`${field}File`]: { uri: a.uri, name: `${field}.jpg`, type: 'image/jpeg' },
      }));
    }
  };

  const handleUpload = async () => {
    if (!data.frontImageFile || !data.backImageFile || !data.plateImageFile) {
      setUploadStatus({ message: 'Vui lòng tải lên đủ 3 ảnh trước khi gửi.', type: 'warning' });
      return;
    }

    try {
      setIsUploading(true);
      setUploadStatus({ message: 'Đang gửi dữ liệu...', type: 'info' });

      const formData = new FormData();
      formData.append('front_image', data.frontImageFile);
      formData.append('back_image', data.backImageFile);
      formData.append('plate_image', data.plateImageFile);
      const userCode =
        user?.userData?.userData?.userCode ||
        user?.userData?.userCode ||
        user?.account?.userCode ||
        user?.userCode ||
        '';
      formData.append('userCode', userCode);
      formData.append('ownerName', data.ownerName || '');
      formData.append('address', data.address || '');
      formData.append('engineNumber', data.engineNumber || '');
      formData.append('chassisNumber', data.chassisNumber || '');
      formData.append('brand', data.brand || '');
      formData.append('modelCode', data.modelCode || '');
      formData.append('color', data.color || '');
      formData.append('capacity', data.capacity || '');
      formData.append('licensePlate', data.licensePlate || '');
      formData.append('firstRegistrationDate', data.firstRegistrationDate || '');
      formData.append('issuingAuthority', data.issuingAuthority || '');
      formData.append('issuedDate', data.issuedDate || '');

      const response = await handdleRegisterVehicle(formData);
      if (response?.ok) {
        setUploadStatus({ message: 'Gửi dữ liệu thành công! Sẽ chuyển về danh sách phương tiện.', type: 'success' });
        Alert.alert('Thành công', response.message || 'Đã gửi!');
        setTimeout(() => navigation.navigate('UserVehicles'), 800);
      } else {
        setUploadStatus({ message: response?.message || 'Gửi thất bại', type: 'error' });
      }
    } catch (error) {
      console.error('Upload error:', error);
      setUploadStatus({ message: `Gửi thất bại: ${error.message}`, type: 'error' });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <MaterialIcons name="edit" size={22} color="#667eea" />
        </View>
        <Text style={styles.title}>Nhập thông tin xe thủ công</Text>
      </View>

      {uploadStatus?.message ? (
        <View style={[
          styles.alert,
          uploadStatus.type === 'success' ? styles.success :
          uploadStatus.type === 'warning' ? styles.warning :
          uploadStatus.type === 'info' ? styles.info : styles.error
        ]}>
          <View style={styles.alertIconContainer}>
            <MaterialIcons 
              name={
                uploadStatus.type === 'success' ? 'check-circle' :
                uploadStatus.type === 'warning' ? 'warning' :
                uploadStatus.type === 'info' ? 'info' : 'error'
              }
              size={20}
              color={
                uploadStatus.type === 'success' ? '#16a34a' :
                uploadStatus.type === 'warning' ? '#ca8a04' :
                uploadStatus.type === 'info' ? '#0284c7' : '#dc2626'
              }
            />
          </View>
          <Text style={styles.alertText}>{uploadStatus.message}</Text>
          <Pressable onPress={() => setUploadStatus(null)} hitSlop={10}>
            <MaterialIcons name="close" size={20} color="#6B7280" />
          </Pressable>
        </View>
      ) : null}

      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* Thông tin chủ xe */}
        <SectionTitle icon="person" text="Thông tin chủ xe" />
        <View style={styles.section}>
          <Field 
            icon="person-outline"
            placeholder="Tên chủ xe" 
            value={data.ownerName} 
            onChangeText={(t) => onChange('ownerName', t)} 
          />
          <Field 
            icon="location-on"
            placeholder="Địa chỉ" 
            value={data.address} 
            onChangeText={(t) => onChange('address', t)} 
          />
        </View>

        {/* Thông tin xe */}
        <SectionTitle icon="two-wheeler" text="Thông tin xe" />
        <View style={styles.section}>
          <Field 
            icon="confirmation-number"
            placeholder="Số máy" 
            value={data.engineNumber} 
            onChangeText={(t) => onChange('engineNumber', t)} 
          />
          <Field 
            icon="numbers"
            placeholder="Số khung" 
            value={data.chassisNumber} 
            onChangeText={(t) => onChange('chassisNumber', t)} 
          />
          <Field 
            icon="local-offer"
            placeholder="Nhãn hiệu" 
            value={data.brand} 
            onChangeText={(t) => onChange('brand', t)} 
          />
          <Field 
            icon="code"
            placeholder="Model code" 
            value={data.modelCode} 
            onChangeText={(t) => onChange('modelCode', t)} 
          />
          <Field 
            icon="palette"
            placeholder="Màu sơn" 
            value={data.color} 
            onChangeText={(t) => onChange('color', t)} 
          />
          <Field 
            icon="speed"
            placeholder="Dung tích (cc)" 
            value={data.capacity} 
            onChangeText={(t) => onChange('capacity', t)} 
            keyboardType="numeric" 
          />
        </View>

        {/* Đăng ký */}
        <SectionTitle icon="description" text="Thông tin đăng ký" />
        <View style={styles.section}>
          <Field 
            icon="pin"
            placeholder="Biển số (VD: 29H1-12345)" 
            value={data.licensePlate} 
            onChangeText={(t) => onChange('licensePlate', t)} 
          />
          <Field 
            icon="calendar-today"
            placeholder="Ngày ĐK lần đầu (YYYY-MM-DD)" 
            value={data.firstRegistrationDate} 
            onChangeText={(t) => onChange('firstRegistrationDate', t)} 
          />
          <Field 
            icon="account-balance"
            placeholder="Cơ quan cấp" 
            value={data.issuingAuthority} 
            onChangeText={(t) => onChange('issuingAuthority', t)} 
          />
          <Field 
            icon="event"
            placeholder="Ngày cấp (YYYY-MM-DD)" 
            value={data.issuedDate} 
            onChangeText={(t) => onChange('issuedDate', t)} 
          />
        </View>

        {/* Upload ảnh */}
        <SectionTitle icon="photo-camera" text="Hình ảnh xe" />
        <View style={styles.section}>
          <ImageUploadCard 
            title="Mặt trước cà vẹt"
            uri={data.frontImage}
            onPick={() => pickImage('frontImage')}
          />
          <ImageUploadCard 
            title="Mặt sau cà vẹt"
            uri={data.backImage}
            onPick={() => pickImage('backImage')}
          />
          <ImageUploadCard 
            title="Biển số xe"
            uri={data.plateImage}
            onPick={() => pickImage('plateImage')}
          />
        </View>

        {/* Submit button */}
        <Pressable 
          style={[styles.submitButton, isUploading && styles.submitButtonDisabled]} 
          onPress={handleUpload} 
          disabled={isUploading}
        >
          {isUploading ? (
            <>
              <ActivityIndicator color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.submitButtonText}>Đang gửi...</Text>
            </>
          ) : (
            <>
              <MaterialIcons name="check-circle" size={22} color="white" />
              <Text style={styles.submitButtonText}>Gửi thông tin đăng ký</Text>
            </>
          )}
        </Pressable>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

function SectionTitle({ icon, text }) {
  return (
    <View style={styles.sectionTitle}>
      <MaterialIcons name={icon} size={20} color="#667eea" />
      <Text style={styles.sectionTitleText}>{text}</Text>
    </View>
  );
}

function Field({ icon, ...props }) {
  return (
    <View style={styles.fieldContainer}>
      <MaterialIcons name={icon} size={20} color="#9CA3AF" style={styles.fieldIcon} />
      <TextInput
        {...props}
        style={styles.input}
        placeholderTextColor="#9CA3AF"
      />
    </View>
  );
}

function ImageUploadCard({ title, uri, onPick }) {
  return (
    <View style={styles.imageCard}>
      <View style={styles.imageCardHeader}>
        <MaterialIcons name="image" size={18} color="#667eea" />
        <Text style={styles.imageCardTitle}>{title}</Text>
      </View>
      
      {uri ? (
        <View style={styles.imagePreviewContainer}>
          <Image source={{ uri }} style={styles.imagePreview} />
          <Pressable style={styles.changeImageButton} onPress={onPick}>
            <MaterialIcons name="edit" size={18} color="#667eea" />
            <Text style={styles.changeImageText}>Đổi ảnh</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable style={styles.uploadButton} onPress={onPick}>
          <MaterialIcons name="add-photo-alternate" size={32} color="#667eea" />
          <Text style={styles.uploadButtonText}>Chọn ảnh từ thư viện</Text>
          <Text style={styles.uploadButtonSubtext}>Tối đa 10MB</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { 
    padding: 20, 
    backgroundColor: '#fff', 
    borderRadius: 16, 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  title: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: '#1A1A2E',
    letterSpacing: 0.3,
    flex: 1,
  },
  alert: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 14, 
    borderRadius: 12, 
    marginBottom: 20,
  },
  alertIconContainer: {
    marginRight: 12,
  },
  alertText: { 
    color: '#1A1A2E', 
    flex: 1, 
    fontSize: 13,
    lineHeight: 18,
  },
  success: { backgroundColor: '#DCFCE7' },
  warning: { backgroundColor: '#FEF9C3' },
  info: { backgroundColor: '#E0F2FE' },
  error: { backgroundColor: '#FEE2E2' },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitleText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A2E',
    marginLeft: 8,
    letterSpacing: 0.3,
  },
  section: {
    gap: 12,
  },
  fieldContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FD',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    height: 52,
  },
  fieldIcon: {
    marginRight: 10,
  },
  input: { 
    flex: 1,
    fontSize: 15,
    color: '#1A1A2E',
    fontWeight: '500',
  },
  imageCard: {
    backgroundColor: '#F8F9FD',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 12,
  },
  imageCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  imageCardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A2E',
    marginLeft: 8,
  },
  imagePreviewContainer: {
    alignItems: 'center',
  },
  imagePreview: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
    marginBottom: 12,
  },
  changeImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#EEF2FF',
    borderRadius: 10,
  },
  changeImageText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '600',
    color: '#667eea',
  },
  uploadButton: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#667eea',
    marginTop: 8,
  },
  uploadButtonSubtext: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  submitButton: {
    backgroundColor: '#667eea',
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    backgroundColor: '#D1D5DB',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
    letterSpacing: 0.5,
  },
});