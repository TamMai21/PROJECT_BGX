import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Image,
  ScrollView,
  TextInput,
  BackHandler,
  TouchableWithoutFeedback,
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { login } from '../redux/slice/userSlice';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser } from '../services/userServices';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FullScreenLoader from '../components/FullScreenLoader';

const LoginScreen = ({ navigation }) => {
  const user = useSelector(state => state.user);
  const dispatch = useDispatch();

  const usernameInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isValidusername, setIsValidusername] = useState(true);
  const [isValidPassword, setIsValidPassword] = useState(true);
  const [whoIsLogging, setWhoIsLogging] = useState('Client');
  const [focusedField, setFocusedField] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    try {
      setIsValidusername(true);
      setIsValidPassword(true);
      
      if (!username) {
        Toast.show({
          type: 'error',
          text1: 'Vui lòng điền đầy đủ thông tin',
        });
        setError('Vui lòng điền đầy đủ thông tin');
        setIsValidusername(false);
        return;
      }
      if (!password) {
        Toast.show({
          type: 'error',
          text1: 'Vui lòng điền đầy đủ thông tin',
        });
        setError('Vui lòng điền đầy đủ thông tin');
        setIsValidPassword(false);
        return;
      }
      
      setLoading(true);
      let response = await loginUser(username, password, whoIsLogging);

      if (response && +response.EC === 1) {
        let groupWithRoles = response.DT.groupWithRoles;
        let userData = response.DT.userData;
        let token = response.DT.access_token;
        let data = {
          isAuthenticated: true,
          token: token,
          account: { groupWithRoles },
          userData: userData,
        };
        Toast.show({
          type: 'success',
          text1: response.EM,
        });
        await AsyncStorage.setItem('jwt', token);
        dispatch(login(data));
      } else {
        Toast.show({
          type: 'error',
          text1: response.EM,
        });
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Login failed, check network and try again',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    navigation.navigate('ForgotPassword');
  };

  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        return true;
      };
      const backHandler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => backHandler.remove();
    }, [])
  );

  useEffect(() => {
    navigation.setOptions({
      gestureEnabled: false,
    });
  }, [navigation]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FullScreenLoader visible={loading} message="Đang đăng nhập..." />
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />

      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <View style={styles.logoWrapper}>
            <Image
              source={require('../assets/Logo_IUH.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
        </View>
        <Text style={styles.appName}>IUH Parking</Text>
        <Text style={styles.appSlogan}>Đại Học Công Nghiệp TP.HCM</Text>
      </View>

      <View style={styles.container}>
        <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 20 }}
        keyboardDismissMode="on-drag"
      >
          {/* Welcome Card */}
          <View style={styles.welcomeCard}>
            <Text style={styles.welcomeTitle}>Xin chào!</Text>
            <Text style={styles.welcomeSubtitle}>
              Đăng nhập để sử dụng ứng dụng bãi đỗ xe IUH Parking
            </Text>
          </View>

          {/* Login Card */}
          <View style={styles.loginCard}>
            <View style={styles.cardHeader}>
              <MaterialIcons name="login" size={28} color="#1565C0" />
              <Text style={styles.loginTitle}>Đăng nhập tài khoản</Text>
            </View>

            {/* Username Input */}
            <View style={styles.inputWrapper}>
              <View style={styles.inputLabelContainer}>
                <MaterialIcons name="badge" size={18} color="#1565C0" />
                <Text style={styles.inputLabel}>Mã người dùng</Text>
              </View>
              <TouchableWithoutFeedback onPress={() => usernameInputRef.current?.focus()}>
                <View style={[
                  styles.inputBox,
                  focusedField === 'username' && styles.inputBoxFocused,
                  !isValidusername && styles.inputBoxError
                ]}>
                  <TextInput
                    ref={usernameInputRef}
                    style={styles.textInput}
                    value={username}
                    onChangeText={setUsername}
                    placeholder="Nhập mã người dùng"
                    placeholderTextColor="#B0BEC5"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loading}
                    returnKeyType="next"
                    onSubmitEditing={() => passwordInputRef.current?.focus()}
                    onFocus={() => setFocusedField('username')}
                    onBlur={() => setFocusedField(null)}
                  />
                  {username.length > 0 && (
                    <MaterialIcons name="check-circle" size={20} color="#4CAF50" />
                  )}
                </View>
              </TouchableWithoutFeedback>
            </View>

            {/* Password Input */}
            <View style={styles.inputWrapper}>
              <View style={styles.inputLabelContainer}>
                <MaterialIcons name="lock" size={18} color="#1565C0" />
                <Text style={styles.inputLabel}>Mật khẩu</Text>
              </View>
              <TouchableWithoutFeedback onPress={() => passwordInputRef.current?.focus()}>
                <View 
                  style={[
                    styles.inputBox,
                    focusedField === 'password' && styles.inputBoxFocused,
                    !isValidPassword && styles.inputBoxError
                  ]}
                >
                  <TextInput
                    ref={passwordInputRef}
                    style={styles.textInput}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Nhập mật khẩu"
                    placeholderTextColor="#B0BEC5"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loading}
                    returnKeyType="done"
                    onSubmitEditing={handleLogin}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                  />
                  <TouchableOpacity
                    style={styles.passwordToggle}
                    onPress={() => setShowPassword(!showPassword)}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name={showPassword ? "eye-outline" : "eye-off-outline"}
                      size={22}
                      color="#78909C"
                    />
                  </TouchableOpacity>
                </View>
              </TouchableWithoutFeedback>
            </View>

            {/* Forgot Password Link */}
            <TouchableOpacity 
              style={styles.forgotPasswordButton}
              onPress={handleForgotPassword}
              activeOpacity={0.7}
            >
              <MaterialIcons name="help-outline" size={16} color="#1565C0" />
              <Text style={styles.forgotPasswordText}>Quên mật khẩu?</Text>
            </TouchableOpacity>

            {/* Login Button */}
            <TouchableOpacity
              style={[styles.loginButton, loading && styles.loginButtonDisabled]}
              onPress={handleLogin}
              activeOpacity={0.8}
              disabled={loading}
            >
              <MaterialIcons name="login" size={22} color="white" />
              <Text style={styles.loginButtonText}>Đăng Nhập</Text>
            </TouchableOpacity>
          </View>

          {/* Features Info */}
          <View style={styles.featuresCard}>
            <Text style={styles.featuresTitle}>Tính năng nổi bật</Text>
            <View style={styles.featuresList}>
              <View style={styles.featureItem}>
                <View style={styles.featureIcon}>
                  <MaterialIcons name="qr-code-scanner" size={20} color="#1565C0" />
                </View>
                <Text style={styles.featureText}>Quét mã QR nhanh chóng</Text>
              </View>
              <View style={styles.featureItem}>
                <View style={styles.featureIcon}>
                  <MaterialIcons name="account-balance-wallet" size={20} color="#1565C0" />
                </View>
                <Text style={styles.featureText}>Thanh toán tiện lợi</Text>
              </View>
              <View style={styles.featureItem}>
                <View style={styles.featureIcon}>
                  <MaterialIcons name="notifications-active" size={20} color="#1565C0" />
                </View>
                <Text style={styles.featureText}>Thông báo thông minh</Text>
              </View>
            </View>
          </View>
        </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.footerDivider} />
        <Text style={styles.footerText}>© {new Date().getFullYear()} Bãi Đỗ Xe Thông Minh IUH Parking</Text>
        <Text style={styles.footerSubtext}>Phiên bản 1.0.0</Text>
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
    paddingVertical: 20,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#1565C0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  logoContainer: {
    marginBottom: 20,
  },
  logoWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  logo: {
    width: 70,
    height: 70,
  },
  appName: {
    fontSize: 26,
    fontWeight: '700',
    color: 'white',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  appSlogan: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  content: {
    flex: 1,
  },
  welcomeCard: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 16,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 8,
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: '#78909C',
    textAlign: 'center',
  },
  loginCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 12,
  },
  loginTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#212121',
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
  inputBoxError: {
    borderColor: '#F44336',
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: '#212121',
    fontWeight: '500',
  },
  passwordToggle: {
    padding: 8,
    marginLeft: 4,
  },
  forgotPasswordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    marginBottom: 24,
    gap: 4,
    padding: 4,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: '#1565C0',
    fontWeight: '600',
  },
  loginButton: {
    backgroundColor: '#1565C0',
    borderRadius: 12,
    paddingVertical: 16,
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
  loginButtonDisabled: {
    backgroundColor: '#90CAF9',
    opacity: 0.7,
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    letterSpacing: 0.5,
  },
  featuresCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 24,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  featuresTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 16,
  },
  featuresList: {
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureText: {
    fontSize: 14,
    color: '#546E7A',
    fontWeight: '500',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  footerDivider: {
    width: 60,
    height: 3,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    marginBottom: 12,
  },
  footerText: {
    fontSize: 13,
    color: '#78909C',
    fontWeight: '600',
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 12,
    color: '#B0BEC5',
  },
});

export default LoginScreen;