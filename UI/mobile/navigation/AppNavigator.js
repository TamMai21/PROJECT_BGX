import React, { useEffect } from 'react';
import { DeviceEventEmitter, StyleSheet, TouchableOpacity, View, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialIcons } from '@expo/vector-icons';

import { useDispatch, useSelector } from 'react-redux';
import { fetchUserAccount, logout } from '../redux/slice/userSlice';
import { AUTH_EXPIRED_EVENT } from '../utils/authSession';


import HomePage from '../screens/HomePage';
import WalletScreen from '../screens/WalletScreen';
import MembershipScreen from '../screens/MembershipScreen';
import PaymentScreen from '../screens/PaymentScreen';
import PaymentSuccessScreen from '../screens/PaymentSuccessScreen';
import TopUpScreen from '../screens/TopUpScreen';
import WithdrawScreen from '../screens/WithdrawScreen';
import TransactionHistoryScreen from '../screens/TransactionHistoryScreen';
import TransactionDetailScreen from '../screens/TransactionDetailScreen';
import PaymentMethodsScreen from '../screens/PaymentMethodsScreen';
import PaymentMethodDetailScreen from '../screens/PaymentMethodDetailScreen';
import AddPaymentMethodScreen from '../screens/AddPaymentMethodScreen';
import WalletSettingsScreen from '../screens/WalletSettingsScreen';
import ChangePinScreen from '../screens/ChangePinScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import AppSettingsScreen from '../screens/AppSettingsScreen';
import HelpScreen from '../screens/HelpScreen';
import AboutScreen from '../screens/AboutScreen';
import LoginScreen from '../screens/LoginScreen';
import ParkingHistoryScreen from '../screens/ParkingHistoryScreen';
import ParkingHistoryDetailScreen from '../screens/ParkingHistoryDetailScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import VerifyCodeScreen from '../screens/VerifyCodeScreen';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';
import PromotionsScreen from '../screens/PromotionsScreen';
import PromotionDetailScreen from '../screens/PromotionDetailScreen';
import ParkingDetailScreen from '../screens/ParkingDetailScreen';
import ForgotChangePasswordScreen from '../screens/ForgotChangePasswordScreen';
import TransferScreen from '../screens/TransferScreen';
import TransferSuccessScreen from '../screens/TransferSuccessScreen';
import UserRegisterVehicleScreen from '../screens/UserRegisterVehicleScreen';
import UserVehicleInfoScreen from '../screens/UserVehicleInfoScreen';
import AIChatScreen from '../screens/AIChatScreen';
import SupportTicketsScreen from '../screens/SupportTicketsScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Utility function để tạo reset listener cho tabs
const createTabResetListener = (tabName, mainScreenName) => {
  return ({ navigation, route }) => ({
    tabPress: e => {
      const isFocused = navigation.isFocused();
      const currentRoute = route?.state?.routes?.[route.state.index]?.name;

      if (isFocused && currentRoute !== mainScreenName) {
        e.preventDefault();
        navigation.navigate(tabName, { screen: mainScreenName });
      }
    },
  });
};

// Placeholder screens cho development
const ParkingMapScreen = () => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    <Text>Bản đồ đỗ xe</Text>
  </View>
);

// Home Stack Navigator - chỉ chứa các màn hình riêng của Home
const HomeStackNavigator = ({ studentInfo, walletInfo, promotions, announcements }) => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeMain" options={{ headerShown: false }}>
        {props => (
          <HomePage
            {...props}
            walletInfo={walletInfo}
            promotions={promotions}
            announcements={announcements}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="ParkingHistory" component={ParkingHistoryScreen} />
      <Stack.Screen name="Promotions" component={PromotionsScreen} />
      <Stack.Screen name="PromotionDetail" component={PromotionDetailScreen} />
      <Stack.Screen name="ParkingDetail" component={ParkingDetailScreen} />
    </Stack.Navigator>
  );
};

// Wallet Stack Navigator - chỉ chứa màn hình chính của Wallet
const WalletStackNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="WalletMain" component={WalletScreen} />
      <Stack.Screen name="WalletSettings" component={WalletSettingsScreen} />
    </Stack.Navigator>
  );
};

// Profile Stack Navigator - chỉ chứa các màn hình riêng của Profile
const ProfileStackNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ProfileMain" component={ProfileScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="AppSettings" component={AppSettingsScreen} />
      <Stack.Screen name="Help" component={HelpScreen} />
      <Stack.Screen name="About" component={AboutScreen} />
      <Stack.Screen name="SupportTickets" component={SupportTicketsScreen} />
      <Stack.Screen name="UserVehicles" component={UserVehicleInfoScreen} />
      <Stack.Screen name="UserRegisterVehicle" component={UserRegisterVehicleScreen} />
      <Stack.Screen name="PaymentMethods" component={PaymentMethodsScreen} />
      <Stack.Screen name="PaymentMethodDetail" component={PaymentMethodDetailScreen} />
      <Stack.Screen name="AddPaymentMethod" component={AddPaymentMethodScreen} />
    </Stack.Navigator>
  );
};

// Parking Location Stack Navigator - chứa màn hình Lịch sử & Vị trí xe
const ParkingLocationStackNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ParkingLocationMain" component={ParkingHistoryScreen} />
      <Stack.Screen name="ParkingHistoryDetail" component={ParkingHistoryDetailScreen} />
    </Stack.Navigator>
  );
};

// Tab Navigator
const TabNavigator = ({ navigation, promotions, announcements }) => {
  const unreadCount = useSelector(state => state.user.unreadNotificationCount || 0);

  return (
    <View style={styles.tabContainer}>
      <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          switch (route.name) {
            case 'Home':
              iconName = 'home';
              break;
            case 'ParkingLocation':
              iconName = 'my-location';
              break;
            case 'Wallet':
              iconName = 'account-balance-wallet';
              break;
            case 'Notifications':
              iconName = 'notifications';
              break;
            case 'Profile':
              iconName = 'person';
              break;
            default:
              iconName = 'help';
          }

          return <MaterialIcons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#1565C0',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen
        name="Home"
        options={{ tabBarLabel: 'Trang chủ' }}
        listeners={createTabResetListener('Home', 'HomeMain')}
      >
        {props => (
          <HomeStackNavigator
            {...props}
            promotions={promotions}
            announcements={announcements}
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="ParkingLocation"
        component={ParkingLocationStackNavigator}
        options={{ tabBarLabel: 'Vị trí xe' }}
        listeners={createTabResetListener('ParkingLocation', 'ParkingLocationMain')}
      />

      <Tab.Screen
        name="Wallet"
        component={WalletStackNavigator}
        options={{ tabBarLabel: 'Ví' }}
        listeners={createTabResetListener('Wallet', 'WalletMain')}
      />

      <Tab.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{
          tabBarLabel: 'Thông báo',
          tabBarBadge: unreadCount > 0 ? (unreadCount > 99 ? '99+' : unreadCount) : undefined,
          tabBarBadgeStyle: {
            backgroundColor: '#E53935',
            color: '#FFFFFF',
            fontSize: 10,
            fontWeight: 'bold',
          }
        }}
      />

      <Tab.Screen
        name="Profile"
        component={ProfileStackNavigator}
        options={{ tabBarLabel: 'Tài khoản' }}
        listeners={createTabResetListener('Profile', 'ProfileMain')}
      />
      </Tab.Navigator>
      <View pointerEvents="box-none" style={styles.aiFloatingLayer}>
        <TouchableOpacity
          style={styles.aiFloatingButton}
          onPress={() => navigation.navigate('AIChat')}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Mở Trợ lý IUH Parking"
        >
          <MaterialIcons name="smart-toy" size={28} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

// Main App Navigator - chứa tất cả màn hình chung và luồng chính
const AppNavigator = ({ promotions, announcements }) => {
  const isLoggedIn = useSelector(state => state.user.isAuthenticated);
  const dispatch = useDispatch();

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(AUTH_EXPIRED_EVENT, () => {
      dispatch(logout());
    });
    dispatch(fetchUserAccount());

    return () => subscription.remove();
  }, [dispatch]);

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          cardStyleInterpolator: ({ current }) => ({
            cardStyle: {
              opacity: current.progress,
            },
          }),
        }}
      >
        {/* Nếu chưa đăng nhập => hiển thị Auth screens */}
        {!isLoggedIn ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
            <Stack.Screen name="VerifyCode" component={VerifyCodeScreen} />
            <Stack.Screen name="ForgotChangePassword" component={ForgotChangePasswordScreen} />
          </>
        ) : (
          <>
            {/* Main App sau khi đăng nhập */}
            <Stack.Screen name="Main">
              {props => (
                <TabNavigator
                  {...props}
                  promotions={promotions}
                  announcements={announcements}
                />
              )}
            </Stack.Screen>

            <Stack.Screen
              name="AIChat"
              component={AIChatScreen}
              options={{ presentation: 'modal', gestureEnabled: true }}
            />

            {/* Các màn hình dùng chung */}
            <Stack.Screen
              name="PaymentMethods"
              component={PaymentMethodsScreen}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen name="PaymentMethodDetail" component={PaymentMethodDetailScreen} />
            <Stack.Screen name="AddPaymentMethod" component={AddPaymentMethodScreen} />
            <Stack.Screen name="ChangePin" component={ChangePinScreen} />
            <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
            <Stack.Screen name="Payment" component={PaymentScreen} />
            <Stack.Screen name="Transfer" component={TransferScreen} />
            <Stack.Screen name="TransferSuccess" component={TransferSuccessScreen} options={{ gestureEnabled: false }} />
            <Stack.Screen
              name="PaymentSuccess"
              component={PaymentSuccessScreen}
              options={{ gestureEnabled: false }}
            />
            <Stack.Screen name="TopUp" component={TopUpScreen} />
            <Stack.Screen name="Withdraw" component={WithdrawScreen} />
            <Stack.Screen name="TransactionHistory" component={TransactionHistoryScreen} />
            <Stack.Screen name="TransactionDetail" component={TransactionDetailScreen} />
            <Stack.Screen name="ParkingMap" component={ParkingMapScreen} />
            <Stack.Screen name="ParkingHistoryDetail" component={ParkingHistoryDetailScreen} />
            <Stack.Screen name="Membership" component={MembershipScreen} />
            <Stack.Screen name="SupportTickets" component={SupportTicketsScreen} />
            <Stack.Screen name="UserRegisterVehicle" component={UserRegisterVehicleScreen} options={{ title:'Đăng ký phương tiện' }} />
            <Stack.Screen name="UserVehicles" component={UserVehicleInfoScreen} options={{ title: 'Phương tiện của tôi' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  tabContainer: {
    flex: 1,
  },
  aiFloatingLayer: {
    position: 'absolute',
    right: 16,
    bottom: 88,
  },
  aiFloatingButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#078ACB',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    elevation: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.28,
    shadowRadius: 7,
  },
});

export default AppNavigator;
