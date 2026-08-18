import React, { useState, useEffect } from 'react';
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
import { handleSubmitVerifyCodeForgotPwd, handleSubmitVerifyForgotPwd } from '../services/accountServices';
import FullScreenLoader from '../components/FullScreenLoader';

const VerifyCodeScreen = ({ route, navigation }) => {
  const { email } = route.params || { email: 'your@email.com' };
  const [code, setCode] = useState('');
  const [countdown, setCountdown] = useState(60);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prevCountdown) => {
        if (prevCountdown <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prevCountdown - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleVerify = async () => {
    if (code.trim() === '') {
      Alert.alert('Thông báo', 'Vui lòng nhập mã xác nhận từ email.');
      return;
    }
  
    try {
      setLoading(true);
      const res = await handleSubmitVerifyCodeForgotPwd({
        verifyInput: code.trim(),
        emailUser: email,
      });
  
      if (res && +res.EC === 1) {
        Alert.alert('Thành công', res.EM || 'Xác minh thành công');
        navigation.navigate('ForgotChangePassword', { email });
      } else {
        Alert.alert('Thông báo', res?.EM || 'Mã xác nhận không đúng. Vui lòng thử lại.');
      }
    } catch (e) {
      Alert.alert('Lỗi', 'Không thể kết nối máy chủ');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (countdown !== 0) return;

    try {
      setLoading(true);
      const res = await handleSubmitVerifyForgotPwd({ emailUser: email });
      if (res && +res.EC === 1) {
        Alert.alert('Thành công', res.EM || 'Mã xác nhận mới đã được gửi.');
        setCountdown(60);
      } else {
        Alert.alert('Lỗi', res?.EM || 'Gửi lại mã thất bại.');
      }
    } catch (e) {
      Alert.alert('Lỗi', 'Không thể kết nối máy chủ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FullScreenLoader visible={loading} message="Đang xử lý..." />
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Xác minh mã</Text>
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
            <MaterialIcons name="mark-email-read" size={56} color="#1565C0" />
          </View>
          <Text style={styles.heroTitle}>Kiểm tra email</Text>
          <Text style={styles.heroSubtitle}>
            Chúng tôi đã gửi mã xác minh đến email của bạn
          </Text>
        </View>

        {/* Email Display */}
        <View style={styles.emailCard}>
          <MaterialIcons name="email" size={20} color="#1565C0" />
          <Text style={styles.emailText}>{email}</Text>
        </View>

        {/* Main Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <MaterialIcons name="pin" size={28} color="#1565C0" />
            <Text style={styles.cardTitle}>Nhập mã xác minh</Text>
          </View>

          <Text style={styles.description}>
            Vui lòng nhập mã 6 chữ số được gửi đến email của bạn
          </Text>

          {/* Code Input */}
          <View style={styles.codeInputContainer}>
            <MaterialIcons name="dialpad" size={24} color="#78909C" style={styles.codeIcon} />
            <TextInput
              style={styles.codeInput}
              value={code}
              onChangeText={setCode}
              placeholder="••••••"
              placeholderTextColor="#B0BEC5"
              keyboardType="number-pad"
              maxLength={6}
            />
          </View>

          {/* Timer Display */}
          {countdown > 0 && (
            <View style={styles.timerContainer}>
              <MaterialIcons name="schedule" size={16} color="#78909C" />
              <Text style={styles.timerText}>
                Mã có hiệu lực trong {countdown} giây
              </Text>
            </View>
          )}

          {/* Verify Button */}
          <TouchableOpacity
            style={styles.verifyButton}
            onPress={handleVerify}
            activeOpacity={0.8}
          >
            <MaterialIcons name="verified-user" size={22} color="white" />
            <Text style={styles.verifyButtonText}>Xác Minh</Text>
          </TouchableOpacity>

          {/* Resend Section */}
          <View style={styles.resendSection}>
            <Text style={styles.resendText}>Không nhận được mã?</Text>
            <TouchableOpacity
              style={[styles.resendButton, countdown > 0 && styles.resendButtonDisabled]}
              onPress={handleResendCode}
              disabled={countdown > 0}
              activeOpacity={0.7}
            >
              <MaterialIcons 
                name="refresh" 
                size={16} 
                color={countdown > 0 ? '#BDBDBD' : '#1565C0'} 
              />
              <Text style={[
                styles.resendButtonText,
                countdown > 0 && styles.resendButtonTextDisabled
              ]}>
                Gửi lại {countdown > 0 ? `(${countdown}s)` : ''}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Help Section */}
        <View style={styles.helpCard}>
          <MaterialIcons name="help-outline" size={24} color="#78909C" />
          <View style={styles.helpContent}>
            <Text style={styles.helpTitle}>Chưa nhận được email?</Text>
            <Text style={styles.helpText}>
              Kiểm tra thư mục spam hoặc chờ vài phút rồi gửi lại
            </Text>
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
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  heroTitle: {
    fontSize: 24,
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
  emailCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  emailText: {
    flex: 1,
    fontSize: 14,
    color: '#0D47A1',
    fontWeight: '600',
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 10,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#212121',
  },
  description: {
    fontSize: 14,
    color: '#78909C',
    marginBottom: 24,
    lineHeight: 20,
  },
  codeInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    backgroundColor: '#FAFAFA',
  },
  codeIcon: {
    marginRight: 12,
  },
  codeInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: '700',
    color: '#212121',
    paddingVertical: 16,
    letterSpacing: 8,
    textAlign: 'center',
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 20,
  },
  timerText: {
    fontSize: 13,
    color: '#78909C',
    fontWeight: '500',
  },
  verifyButton: {
    backgroundColor: '#1565C0',
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
    elevation: 4,
    shadowColor: '#1565C0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  verifyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  resendSection: {
    alignItems: 'center',
  },
  resendText: {
    fontSize: 14,
    color: '#78909C',
    marginBottom: 8,
  },
  resendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  resendButtonDisabled: {
    backgroundColor: '#F5F5F5',
  },
  resendButtonText: {
    fontSize: 14,
    color: '#1565C0',
    fontWeight: '600',
  },
  resendButtonTextDisabled: {
    color: '#BDBDBD',
  },
  helpCard: {
    flexDirection: 'row',
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 24,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  helpContent: {
    flex: 1,
  },
  helpTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 2,
  },
  helpText: {
    fontSize: 13,
    color: '#78909C',
    lineHeight: 18,
  },
});

export default VerifyCodeScreen;