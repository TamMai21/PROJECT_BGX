import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    StatusBar,
    Image,
    ScrollView
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { logoutUser } from '../services/userServices';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';
import { logout } from '../redux/slice/userSlice';
import { SafeAreaView } from 'react-native-safe-area-context';
import FullScreenLoader from '../components/FullScreenLoader';

const ProfileScreen = ({ navigation }) => {
    const dispatch = useDispatch();
    const user = useSelector(state => state.user);
    const [loading, setLoading] = useState(false);

    const userInfo = user.userData.userData || {
        userCode: '',
        name: '',
        phoneNumber: '',
        email: '',
        gender: true,
        dateOfBirth: '',
        address: '',
        role: '',
        balance: 0
    };

    const menuSections = [
        {
            title: 'Tài khoản',
            items: [
                { id: 'personal', title: 'Thông tin cá nhân', icon: 'person', color: '#1565C0', screen: 'EditProfile' },
                { id: 'change-password', title: 'Đổi mật khẩu', icon: 'lock', color: '#FF5722', screen: 'ChangePassword' },
            ]
        },
        {
            title: 'Phương tiện',
            items: [
                { id: 'vehicles', title: 'Phương tiện của tôi', icon: 'directions-car', color: '#2E7D32', screen: 'UserVehicles' },
                { id: 'register-vehicle', title: 'Đăng ký phương tiện', icon: 'add-circle', color: '#1E88E5', screen: 'UserRegisterVehicle' },
            ]
        },
        {
            title: 'Thanh toán',
            items: [
                { id: 'membership', title: 'Gói giữ xe', icon: 'card-membership', color: '#7B1FA2', screen: 'Membership' },
                { id: 'payment', title: 'Phương thức thanh toán', icon: 'credit-card', color: '#F44336', screen: 'PaymentMethods' },
            ]
        },
        {
            title: 'Hỗ trợ',
            items: [
                { id: 'tickets', title: 'Phiếu hỗ trợ dịch vụ', icon: 'headset', color: '#E91E63', screen: 'SupportTickets' },
                { id: 'settings', title: 'Cài đặt', icon: 'settings', color: '#FF9800', screen: 'AppSettings' },
                { id: 'help', title: 'Trợ giúp & Hỗ trợ', icon: 'help-outline', color: '#9C27B0', screen: 'Help' },
                { id: 'about', title: 'Về ứng dụng', icon: 'info-outline', color: '#607D8B', screen: 'About' },
            ]
        }
    ];

    const formatCurrency = (value) => {
        if (!value) return '0đ';
        return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + 'đ';
    };

    const handleLogout = async () => {
        try {
            setLoading(true);
            let data = await logoutUser();
            await AsyncStorage.clear();
            dispatch(logout());
            if (data?.ok) {
                Toast.show({ type: 'success', text1: 'Đăng xuất thành công' });
            } else {
                Toast.show({ type: 'error', text1: 'Đăng xuất thất bại' });
            }
        } catch (error) {
            Toast.show({ type: 'error', text1: 'Không thể đăng xuất. Vui lòng thử lại.' });
        } finally {
            setLoading(false);
        }
    };

    const MenuItem = ({ item }) => (
        <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate(item.screen)}
            activeOpacity={0.7}
        >
            <View style={[styles.menuIconContainer, { backgroundColor: `${item.color}15` }]}>
                <MaterialIcons name={item.icon} size={22} color={item.color} />
            </View>
            <Text style={styles.menuTitle}>{item.title}</Text>
            <Ionicons name="chevron-forward" size={20} color="#BDBDBD" />
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.safeArea} edges={['top']}>
            <FullScreenLoader visible={loading} message="Đang đăng xuất..." />
            <StatusBar barStyle="light-content" backgroundColor="#1565C0" />
            
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Tài khoản</Text>
            </View>

            <View style={styles.container}>
                <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Profile Card */}
                <View style={styles.profileCard}>
                    <View style={styles.profileHeader}>
                        <View style={styles.avatarWrapper}>
                            {userInfo.avatar ? (
                                <Image source={{ uri: userInfo.avatar }} style={styles.avatar} />
                            ) : (
                                <View style={styles.avatarPlaceholder}>
                                    <Text style={styles.avatarText}>
                                        {userInfo.name?.charAt(0)?.toUpperCase() || 'U'}
                                    </Text>
                                </View>
                            )}
                            <TouchableOpacity
                                style={styles.editAvatarButton}
                                onPress={() => navigation.navigate('EditProfile')}
                            >
                                <MaterialIcons name="camera-alt" size={16} color="white" />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.profileInfo}>
                            <Text style={styles.userName}>{userInfo.name}</Text>
                            <Text style={styles.userRole}>{userInfo.role}</Text>
                            <View style={styles.badgeRow}>
                                <View style={styles.userCodeBadge}>
                                    <MaterialIcons name="badge" size={14} color="#1565C0" />
                                    <Text style={styles.userCode}>{userInfo.userCode}</Text>
                                </View>
                                <View style={styles.rfidBadge}>
                                    <MaterialIcons name="nfc" size={14} color="#2E7D32" />
                                    <Text style={styles.rfidCode}>RFID: {userInfo.rfidCard || 'F464DE00'}</Text>
                                </View>
                            </View>
                        </View>
                    </View>

                    {/* Balance Card */}
                    <View style={styles.balanceCard}>
                        <View style={styles.balanceLeft}>
                            <View style={styles.balanceIconContainer}>
                                <MaterialIcons name="account-balance-wallet" size={24} color="#1565C0" />
                            </View>
                            <View>
                                <Text style={styles.balanceLabel}>Số dư tài khoản</Text>
                                <Text style={styles.balanceAmount}>{formatCurrency(userInfo.balance)}</Text>
                            </View>
                        </View>
                        <TouchableOpacity style={styles.topUpButton}>
                            <MaterialIcons name="add" size={18} color="white" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Quick Info Grid */}
                <View style={styles.quickInfoGrid}>
                    <View style={styles.quickInfoItem}>
                        <MaterialIcons name="email" size={20} color="#1565C0" />
                        <Text style={styles.quickInfoLabel}>Email</Text>
                        <Text style={styles.quickInfoValue} numberOfLines={1}>{userInfo.email}</Text>
                    </View>
                    <View style={styles.quickInfoItem}>
                        <MaterialIcons name="phone" size={20} color="#4CAF50" />
                        <Text style={styles.quickInfoLabel}>Điện thoại</Text>
                        <Text style={styles.quickInfoValue}>{userInfo.phoneNumber}</Text>
                    </View>
                    <View style={styles.quickInfoItem}>
                        <MaterialIcons name="nfc" size={20} color="#E65100" />
                        <Text style={styles.quickInfoLabel}>Thẻ xe RFID</Text>
                        <Text style={[styles.quickInfoValue, { color: '#E65100' }]}>{userInfo.rfidCard || 'F464DE00'}</Text>
                    </View>
                </View>

                {/* Menu Sections */}
                {menuSections.map((section, index) => (
                    <View key={index} style={styles.menuSection}>
                        <Text style={styles.menuSectionTitle}>{section.title}</Text>
                        <View style={styles.menuCard}>
                            {section.items.map((item, itemIndex) => (
                                <React.Fragment key={item.id}>
                                    <MenuItem item={item} />
                                    {itemIndex < section.items.length - 1 && <View style={styles.divider} />}
                                </React.Fragment>
                            ))}
                        </View>
                    </View>
                ))}

                {/* Logout Button */}
                <TouchableOpacity
                    style={styles.logoutButton}
                    onPress={handleLogout}
                    activeOpacity={0.7}
                >
                    <View style={styles.logoutIconContainer}>
                        <MaterialIcons name="logout" size={20} color="#F44336" />
                    </View>
                    <Text style={styles.logoutText}>Đăng xuất</Text>
                </TouchableOpacity>

                <View style={styles.versionContainer}>
                    <Text style={styles.versionText}>Phiên bản 1.0.0</Text>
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
    profileCard: {
        backgroundColor: 'white',
        marginBottom: 16,
        paddingTop: 24,
        paddingHorizontal: 20,
        paddingBottom: 20,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
    },
    profileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    avatarWrapper: {
        position: 'relative',
        marginRight: 16,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        borderWidth: 3,
        borderColor: '#E3F2FD',
    },
    avatarPlaceholder: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#1565C0',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#E3F2FD',
    },
    avatarText: {
        color: 'white',
        fontSize: 32,
        fontWeight: '700',
    },
    editAvatarButton: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#1565C0',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'white',
    },
    profileInfo: {
        flex: 1,
    },
    userName: {
        fontSize: 22,
        fontWeight: '700',
        color: '#212121',
        marginBottom: 4,
    },
    userRole: {
        fontSize: 14,
        color: '#78909C',
        marginBottom: 8,
    },
    badgeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
    },
    userCodeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#E3F2FD',
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        gap: 4,
    },
    userCode: {
        fontSize: 12,
        color: '#1565C0',
        fontWeight: '600',
    },
    rfidBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#E8F5E9',
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        gap: 4,
    },
    rfidCode: {
        fontSize: 12,
        color: '#2E7D32',
        fontWeight: '700',
    },
    balanceCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#FAFAFA',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    balanceLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        gap: 12,
    },
    balanceIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: '#E3F2FD',
        justifyContent: 'center',
        alignItems: 'center',
    },
    balanceLabel: {
        fontSize: 13,
        color: '#78909C',
        marginBottom: 2,
    },
    balanceAmount: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1565C0',
    },
    topUpButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#1565C0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    quickInfoGrid: {
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: 16,
        marginBottom: 24,
    },
    quickInfoItem: {
        flex: 1,
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
    },
    quickInfoLabel: {
        fontSize: 12,
        color: '#78909C',
        marginTop: 8,
        marginBottom: 4,
    },
    quickInfoValue: {
        fontSize: 13,
        fontWeight: '600',
        color: '#212121',
        textAlign: 'center',
    },
    menuSection: {
        marginBottom: 24,
    },
    menuSectionTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#546E7A',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        paddingHorizontal: 16,
        marginBottom: 12,
    },
    menuCard: {
        backgroundColor: 'white',
        marginHorizontal: 16,
        borderRadius: 12,
        overflow: 'hidden',
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    menuIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    menuTitle: {
        flex: 1,
        fontSize: 15,
        fontWeight: '500',
        color: '#212121',
    },
    divider: {
        height: 1,
        backgroundColor: '#F5F5F5',
        marginLeft: 68,
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'white',
        marginHorizontal: 16,
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#FFEBEE',
    },
    logoutIconContainer: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#FFEBEE',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
    },
    logoutText: {
        color: '#F44336',
        fontSize: 15,
        fontWeight: '600',
    },
    versionContainer: {
        alignItems: 'center',
        paddingVertical: 20,
    },
    versionText: {
        color: '#B0BEC5',
        fontSize: 13,
    },
});

export default ProfileScreen;