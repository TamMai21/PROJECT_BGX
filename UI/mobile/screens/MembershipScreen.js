import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, StatusBar, Alert } from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { getUserAccount, cancelPackage } from '../services/userServices';

// Membership data from the JSON file
const membershipData = {
    "membershipTypes": [
        {
            "id": "all",
            "name": "DANH SÁCH GÓI GIỮ XE",
            "isActive": true,
            "packages": [
                {
                    "id": "student-basic",
                    "name": "GÓI TIẾT KIỆM (30 NGÀY)",
                    "isActive": false,
                    "duration": 30,
                    "durationUnit": "ngày",
                    "price": 60000,
                    "savedAmount": 60000,
                    "description": "Gói tiết kiệm chi phí gửi xe theo tháng (1 lượt/ngày = 120.000đ)",
                    "benefits": [
                        "Tiết kiệm 60.000đ (50%) so với gửi trung bình 1 lượt mỗi ngày/4k 1 lượt",
                        "Áp dụng tại tất cả các khu vực bãi đỗ xe",
                        "Hỗ trợ quản lý thẻ giữ xe thông minh"
                    ],
                    "badge": null,
                    "terms": [
                        "Thời hạn sử dụng 30 ngày kể từ ngày đăng ký",
                        "Không hoàn tiền sau khi đăng ký",
                        "Chỉ sử dụng cho 1 phương tiện đã đăng ký"
                    ],
                    "color": "#E3F2FD"
                },
                {
                    "id": "student-premium",
                    "name": "GÓI NÂNG CẤP (90 NGÀY)",
                    "isActive": false,
                    "duration": 90,
                    "durationUnit": "ngày",
                    "price": 160000,
                    "savedAmount": 200000,
                    "description": "Gói giữ xe ưu đãi theo quý (1 lượt/ngày = 360.000đ)",
                    "benefits": [
                        "Tiết kiệm 200.000đ so với gửi trung bình 1 lượt mỗi ngày/4k 1 lượt",
                        "Vị trí đỗ xe ưu tiên tại các khu vực đông đúc",
                        "Ưu đãi gửi xe tại tất cả bãi đỗ trong trường"
                    ],
                    "badge": "PHỔ BIẾN",
                    "terms": [
                        "Thời hạn sử dụng 90 ngày kể từ ngày đăng ký",
                        "Không hoàn tiền sau khi đăng ký",
                        "Chỉ sử dụng cho 1 phương tiện đã đăng ký"
                    ],
                    "color": "#E8F5E9"
                },
                {
                    "id": "student-vip",
                    "name": "GÓI SIÊU CẤP (180 NGÀY)",
                    "isActive": false,
                    "duration": 180,
                    "durationUnit": "ngày",
                    "price": 300000,
                    "savedAmount": 420000,
                    "description": "Gói giữ xe VIP nửa năm tiết kiệm vượt trội (1 lượt/ngày = 720.000đ)",
                    "benefits": [
                        "Tiết kiệm 420.000đ so với gửi trung bình 1 lượt mỗi ngày/4k 1 lượt",
                        "Vị trí đỗ xe VIP dành riêng tại tất cả khu vực",
                        "Hỗ trợ tìm chỗ đỗ xe ưu tiên qua ứng dụng",
                        "Miễn phí đỗ xe ngoài giờ (sau 22:00)"
                    ],
                    "badge": "VIP",
                    "terms": [
                        "Thời hạn sử dụng 180 ngày kể từ ngày đăng ký",
                        "Không hoàn tiền sau khi đăng ký",
                        "Chỉ sử dụng cho 1 phương tiện đã đăng ký",
                        "Đỗ xe miễn phí ngoài giờ từ 22:00 - 06:00"
                    ],
                    "color": "#FFF3E0"
                },
                {
                    "id": "teacher-vip",
                    "name": "GÓI VIP TOÀN NIÊN (365 NGÀY)",
                    "isActive": false,
                    "duration": 365,
                    "durationUnit": "ngày",
                    "price": 460000,
                    "savedAmount": 1000000,
                    "description": "Gói đặc quyền VIP toàn năm (1 lượt/ngày = 1.460.000đ)",
                    "benefits": [
                        "Tiết kiệm 1.000.000đ so với gửi trung bình 1 lượt mỗi ngày/4k 1 lượt",
                        "Vị trí đỗ xe VIP dành riêng",
                        "Hỗ trợ giữ chỗ đỗ xe qua ứng dụng linh hoạt",
                        "Miễn phí đỗ xe ngoài giờ và cuối tuần"
                    ],
                    "badge": "ĐẶC QUYỀN VIP",
                    "terms": [
                        "Gói VIP có giá trị trong 365 ngày kể từ ngày thanh toán",
                        "Không áp dụng cùng lúc với các gói thành viên khác",
                        "Có quyền đỗ xe tại khu vực VIP",
                        "Được hỗ trợ đặt chỗ trước qua ứng dụng"
                    ],
                    "color": "#F3E5F5"
                }
            ]
        }
    ]
};

const MembershipScreen = ({ navigation, route }) => {
    const [currentActivePackageId, setCurrentActivePackageId] = useState(route?.params?.activePackageId || null);
    const [activePkgObj, setActivePkgObj] = useState(null);
    const [selectedType, setSelectedType] = useState(membershipData.membershipTypes[0]);
    const [selectedPackage, setSelectedPackage] = useState(null);
    const [showTerms, setShowTerms] = useState(false);

    useFocusEffect(
        useCallback(() => {
            let isMounted = true;
            const checkActiveMembership = async () => {
                try {
                    const res = await getUserAccount();
                    const userData = res?.data?.user || res?.data?.userData || res?.data;
                    const activePkg = userData?.activePackage;
                    if (isMounted) setActivePkgObj(activePkg || null);

                    const isCancelled = activePkg?.status === 'CANCELLED' || activePkg?.status === 'CANCELED';
                    const isNotExpired = activePkg?.expiresAt ? new Date(activePkg.expiresAt) >= new Date() : true;
                    
                    const paramPackageId = route?.params?.activePackageId;
                    let targetPkgId = paramPackageId || activePkg?.packageId;
                    const pkgName = (activePkg?.packageName || '').toLowerCase();

                    // Chuẩn hóa khớp packageId giữa DB (standard_30d) và Mobile UI (student-basic)
                    if (targetPkgId === 'standard_30d' || pkgName.includes('30 ngày') || pkgName.includes('tiết kiệm')) {
                        targetPkgId = 'student-basic';
                    } else if (targetPkgId === 'vip_90d' || pkgName.includes('90 ngày') || pkgName.includes('nâng cấp')) {
                        targetPkgId = 'student-premium';
                    } else if (pkgName.includes('180 ngày') || pkgName.includes('siêu cấp')) {
                        targetPkgId = 'student-vip';
                    }

                    if (targetPkgId && (activePkg?.status === 'ACTIVE' || activePkg?.status === 'APPROVED' || isCancelled || paramPackageId) && isNotExpired) {
                        if (isMounted) setCurrentActivePackageId(targetPkgId);
                        await AsyncStorage.setItem('@user_active_membership', targetPkgId);
                    } else {
                        if (isMounted) setCurrentActivePackageId(null);
                        await AsyncStorage.removeItem('@user_active_membership');
                    }
                } catch (e) {
                    console.log('Error reading active membership:', e);
                }
            };
            checkActiveMembership();
            return () => { isMounted = false; };
        }, [route?.params?.activePackageId])
    );

    const handleCancelPackage = async () => {
        try {
            const resAcc = await getUserAccount();
            const userData = resAcc?.data?.user || resAcc?.data?.userData || resAcc?.data;
            const userCode = userData?.userCode;
            if (!userCode) {
                Alert.alert('Thông báo', 'Không tìm thấy mã người dùng.');
                return;
            }

            const expDateStr = activePkgObj?.expiresAt ? new Date(activePkgObj.expiresAt).toLocaleDateString('vi-VN') : '';
            Alert.alert(
                'Xác nhận hủy gói cước',
                `Bạn có chắc chắn muốn hủy gói cước này?\n\nLưu ý: Sau khi hủy, gói cước vẫn giữ hiệu lực sử dụng miễn phí gửi xe đến hết ngày ${expDateStr || 'hết thời hạn'}.`,
                [
                    { text: 'Hủy bỏ', style: 'cancel' },
                    {
                        text: 'Xác nhận hủy',
                        style: 'destructive',
                        onPress: async () => {
                            try {
                                const res = await cancelPackage({ userCode, reason: "Người dùng chủ động hủy gói cước" });
                                if (res?.ok) {
                                    Alert.alert('Thành công', `Đã hủy gói cước thành công!\nGói của bạn vẫn được sử dụng miễn phí đến ngày ${expDateStr || 'hết hạn'}.`);
                                    const freshAcc = await getUserAccount();
                                    const newPkg = freshAcc?.data?.activePackage;
                                    setActivePkgObj(newPkg);
                                } else {
                                    Alert.alert('Lỗi', res?.message || 'Hủy gói thất bại!');
                                }
                            } catch (err) {
                                Alert.alert('Lỗi', 'Lỗi kết nối khi gửi yêu cầu hủy gói cước!');
                            }
                        }
                    }
                ]
            );
        } catch (err) {
            console.log('Error canceling package:', err);
        }
    };

    // Format currency
    const formatCurrency = (amount) => {
        return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + 'đ';
    };

    return (
        <SafeAreaView style={styles.safeArea} edges={['top']}>
            <StatusBar barStyle="light-content" backgroundColor="#1565C0" />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color="white" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Gói thành viên</Text>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.container}>
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={true}
                    bounces={true}
                    keyboardShouldPersistTaps="handled"
                >
                {/* Package Cards */}
                <View style={styles.packagesContainer}>
                    {selectedType.packages.map((pkg) => {
                        const isPkgCancelled = activePkgObj?.status === 'CANCELLED' || activePkgObj?.status === 'CANCELED';
                        const isPkgActive = Boolean(
                            (currentActivePackageId && pkg.id === currentActivePackageId) ||
                            (activePkgObj && (activePkgObj.status === 'ACTIVE' || activePkgObj.status === 'APPROVED' || isPkgCancelled) && (
                                pkg.id === activePkgObj.packageId ||
                                (activePkgObj.packageId === 'standard_30d' && pkg.id === 'student-basic') ||
                                (activePkgObj.packageId === 'vip_90d' && pkg.id === 'student-premium') ||
                                (activePkgObj.packageName && pkg.name.toLowerCase().includes('30') && activePkgObj.packageName.toLowerCase().includes('30'))
                            ))
                        );
                        const expDateStr = activePkgObj?.expiresAt ? new Date(activePkgObj.expiresAt).toLocaleDateString('vi-VN') : '';

                        return (
                        <View
                            key={pkg.id}
                            style={[
                                styles.packageCard,
                                { backgroundColor: pkg.color || '#E3F2FD' }
                            ]}
                        >
                            {isPkgActive && (
                                <View style={[styles.activeTag, isPkgCancelled && { backgroundColor: '#D97706' }]}>
                                    <Ionicons name={isPkgCancelled ? "alert-circle" : "checkmark-circle"} size={13} color="white" style={{ marginRight: 4 }} />
                                    <Text style={styles.activeTagText}>
                                        {isPkgCancelled ? 'Đã hủy gia hạn' : 'Đang sử dụng'}
                                    </Text>
                                </View>
                            )}
                            <Text style={styles.packageName}>{pkg.name}</Text>
                            <Text style={styles.packageDuration}>
                                {pkg.duration} {pkg.durationUnit}
                            </Text>
                            <View style={styles.priceContainer}>
                                <Text style={styles.packagePrice}>{formatCurrency(pkg.price)}</Text>
                                {pkg.savedAmount > 0 && (
                                    <Text style={styles.savedAmount}>
                                        Tiết kiệm {formatCurrency(pkg.savedAmount)}
                                    </Text>
                                )}
                            </View>
                            <Text style={styles.packageDescription}>{pkg.description}</Text>

                            <View style={styles.benefitsContainer}>
                                {pkg.benefits.map((benefit, index) => (
                                    <View key={index} style={styles.benefitItem}>
                                        <MaterialIcons name="check-circle" size={18} color="#1565C0" />
                                        <Text style={styles.benefitText}>{benefit}</Text>
                                    </View>
                                ))}
                            </View>

                            <TouchableOpacity
                                style={styles.viewTermsButton}
                                onPress={() => {
                                    setSelectedPackage(pkg);
                                    setShowTerms(true);
                                }}
                            >
                                <Text style={styles.viewTermsText}>Xem điều khoản</Text>
                            </TouchableOpacity>

                            {!isPkgActive ? (
                                <TouchableOpacity
                                    style={styles.registerButton}
                                    onPress={() => {
                                        navigation.navigate('Payment', {
                                            amount: pkg.price,
                                            description: `Đăng ký ${pkg.name} - ${pkg.duration} ${pkg.durationUnit}`,
                                            packageId: pkg.id,
                                            packageName: pkg.name,
                                            type: 'membership'
                                        });
                                    }}
                                >
                                    <Text style={styles.registerButtonText}>Đăng ký ngay</Text>
                                </TouchableOpacity>
                            ) : isPkgCancelled ? (
                                <View style={{ marginTop: 10 }}>
                                    <Text style={{ fontSize: 12, color: '#B45309', marginBottom: 6, fontWeight: '600', textAlign: 'center' }}>
                                        Hiệu lực sử dụng đến: {expDateStr}
                                    </Text>
                                    <TouchableOpacity
                                        style={[styles.registerButton, { backgroundColor: '#1565C0' }]}
                                        onPress={() => {
                                            navigation.navigate('Payment', {
                                                amount: pkg.price,
                                                description: `Đăng ký lại ${pkg.name} - ${pkg.duration} ${pkg.durationUnit}`,
                                                packageId: pkg.id,
                                                packageName: pkg.name,
                                                type: 'membership'
                                            });
                                        }}
                                    >
                                        <Text style={styles.registerButtonText}>Đăng ký lại / Gia hạn</Text>
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <View style={{ marginTop: 12 }}>
                                    {expDateStr ? (
                                        <View style={styles.activeExpiryBox}>
                                            <Ionicons name="calendar-outline" size={14} color="#1565C0" />
                                            <Text style={styles.activeExpiryText}>
                                                Hạn dùng: {expDateStr}
                                            </Text>
                                        </View>
                                    ) : null}
                                    <View style={{ flexDirection: 'row', gap: 10 }}>
                                        <TouchableOpacity
                                            style={[styles.registerButton, styles.renewButton]}
                                            onPress={() => {
                                                navigation.navigate('Payment', {
                                                    amount: pkg.price,
                                                    description: `Gia hạn ${pkg.name} - ${pkg.duration} ${pkg.durationUnit}`,
                                                    packageId: pkg.id,
                                                    packageName: pkg.name,
                                                    type: 'membership'
                                                });
                                            }}
                                        >
                                            <Ionicons name="refresh" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                                            <Text style={styles.registerButtonText}>Gia hạn</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={styles.cancelPackageButton}
                                            onPress={handleCancelPackage}
                                        >
                                            <Text style={styles.cancelPackageButtonText}>Hủy gói</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            )}
                        </View>
                    );
                    })}
                </View>
            </ScrollView>

            {/* Terms Modal */}
            {showTerms && selectedPackage && (
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Điều khoản sử dụng</Text>
                            <TouchableOpacity onPress={() => setShowTerms(false)}>
                                <MaterialIcons name="close" size={24} color="#212121" />
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={styles.modalBody}>
                            {selectedPackage.terms.map((term, index) => (
                                <View key={index} style={styles.termItem}>
                                    <Text style={styles.termNumber}>{index + 1}.</Text>
                                    <Text style={styles.termText}>{term}</Text>
                                </View>
                            ))}
                        </ScrollView>
                        <TouchableOpacity
                            style={styles.modalButton}
                            onPress={() => setShowTerms(false)}
                        >
                            <Text style={styles.modalButtonText}>Đóng</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}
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
        backgroundColor: '#FFFFFF',
        minHeight: 0,
    },
    header: {
        backgroundColor: '#1565C0',
        paddingVertical: 16,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: 'white',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 70,
    },
    typeSelector: {
        flexDirection: 'row',
        marginBottom: 16,
        backgroundColor: '#F5F5F5',
        borderRadius: 8,
        padding: 4,
    },
    typeButton: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 6,
    },
    selectedTypeButton: {
        backgroundColor: '#1565C0',
    },
    typeButtonText: {
        fontSize: 13,
        fontWeight: '500',
        color: '#616161',
    },
    selectedTypeButtonText: {
        color: 'white',
    },
    packagesContainer: {
        marginBottom: 20,
    },
    packageCard: {
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    activeTag: {
        position: 'absolute',
        top: 0,
        right: 0,
        backgroundColor: '#1565C0',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderTopRightRadius: 12,
        borderBottomLeftRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
    },
    activeTagText: {
        color: 'white',
        fontSize: 12,
        fontWeight: '700',
    },
    packageName: {
        fontSize: 18,
        fontWeight: '700',
        color: '#212121',
        marginBottom: 4,
    },
    packageDuration: {
        fontSize: 14,
        color: '#616161',
        marginBottom: 8,
    },
    priceContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    packagePrice: {
        fontSize: 22,
        fontWeight: '700',
        color: '#1565C0',
        marginRight: 8,
    },
    savedAmount: {
        fontSize: 14,
        color: '#4CAF50',
        fontWeight: '500',
    },
    packageDescription: {
        fontSize: 14,
        color: '#616161',
        marginBottom: 16,
    },
    benefitsContainer: {
        marginBottom: 16,
    },
    benefitItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    benefitText: {
        fontSize: 14,
        color: '#212121',
        marginLeft: 8,
        flex: 1,
    },
    viewTermsButton: {
        alignSelf: 'flex-start',
        marginBottom: 16,
    },
    viewTermsText: {
        fontSize: 14,
        color: '#1565C0',
        textDecorationLine: 'underline',
    },
    registerButton: {
        backgroundColor: '#1565C0',
        borderRadius: 8,
        paddingVertical: 12,
        alignItems: 'center',
    },
    registerButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
    activeExpiryBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        paddingVertical: 7,
        paddingHorizontal: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#BBDEFB',
    },
    activeExpiryText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#1565C0',
        marginLeft: 6,
    },
    renewButton: {
        flex: 1.2,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#1565C0',
    },
    cancelPackageButton: {
        flex: 0.8,
        backgroundColor: '#FFFFFF',
        borderWidth: 1.5,
        borderColor: '#EF5350',
        borderRadius: 8,
        paddingVertical: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelPackageButtonText: {
        color: '#D32F2F',
        fontSize: 15,
        fontWeight: '600',
    },
    modalOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
    },
    modalContent: {
        backgroundColor: 'white',
        borderRadius: 12,
        width: '100%',
        maxHeight: '80%',
        padding: 16,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#212121',
    },
    modalBody: {
        maxHeight: 300,
    },
    termItem: {
        flexDirection: 'row',
        marginBottom: 12,
    },
    termNumber: {
        fontSize: 14,
        color: '#212121',
        marginRight: 8,
        fontWeight: '500',
    },
    termText: {
        fontSize: 14,
        color: '#616161',
        flex: 1,
    },
    modalButton: {
        backgroundColor: '#1565C0',
        borderRadius: 8,
        paddingVertical: 12,
        alignItems: 'center',
        marginTop: 16,
    },
    modalButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
});

export default MembershipScreen;