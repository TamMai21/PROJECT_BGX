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
            "id": "student",
            "name": "GÓI CHO SINH VIÊN",
            "isActive": true,
            "packages": [
                {
                    "id": "student-basic",
                    "name": "GÓI TIẾT KIỆM",
                    "isActive": false,
                    "duration": 30,
                    "durationUnit": "ngày",
                    "price": 350000,
                    "savedAmount": 50000,
                    "description": "Gói tiết kiệm dành cho sinh viên",
                    "benefits": [
                        "Tiết kiệm đến 15% phí gửi xe",
                        "Nhận được ưu đãi đặc biệt từ căn tin trường",
                        "Nhận thêm 20 điểm tích lũy SV-Points"
                    ],
                    "badge": null,
                    "terms": [
                        "Thời hạn sử dụng 30 ngày kể từ ngày đăng ký",
                        "Không hoàn tiền sau khi đăng ký",
                        "Chỉ sử dụng cho 1 phương tiện đã đăng ký",
                        "Ưu đãi căn tin áp dụng tại các gian hàng đối tác"
                    ],
                    "color": "#E3F2FD"
                },
                {
                    "id": "student-premium",
                    "name": "GÓI NÂNG CẤP",
                    "isActive": false,
                    "duration": 90,
                    "durationUnit": "ngày",
                    "price": 900000,
                    "savedAmount": 150000,
                    "description": "Gói nâng cấp dành cho sinh viên",
                    "benefits": [
                        "Tiết kiệm đến 20% phí gửi xe",
                        "Vị trí đỗ xe ưu tiên tại các khu vực đông đúc",
                        "Nhận được ưu đãi đặc biệt từ căn tin và thư viện trường",
                        "Nhận thêm 60 điểm tích lũy SV-Points"
                    ],
                    "badge": "PHỔ BIẾN",
                    "terms": [
                        "Thời hạn sử dụng 90 ngày kể từ ngày đăng ký",
                        "Không hoàn tiền sau khi đăng ký",
                        "Chỉ sử dụng cho 1 phương tiện đã đăng ký",
                        "Ưu đãi áp dụng tại căn tin và thư viện"
                    ],
                    "color": "#E8F5E9"
                },
                {
                    "id": "student-vip",
                    "name": "GÓI SIÊU CẤP",
                    "isActive": false,
                    "duration": 180,
                    "durationUnit": "ngày",
                    "price": 1500000,
                    "savedAmount": 350000,
                    "description": "Gói siêu cấp dành cho sinh viên",
                    "benefits": [
                        "Tiết kiệm đến 25% phí gửi xe",
                        "Vị trí đỗ xe VIP dành riêng tại tất cả cả khu vực",
                        "Nhận được ưu đãi đặc biệt từ tất cả các dịch vụ trong trường",
                        "Hỗ trợ tìm chỗ đỗ xe ưu tiên qua ứng dụng",
                        "Nhận thêm 150 điểm tích lũy SV-Points",
                        "Miễn phí đỗ xe ngoài giờ (sau 22:00)"
                    ],
                    "badge": "VIP",
                    "terms": [
                        "Thời hạn sử dụng 180 ngày kể từ ngày đăng ký",
                        "Không hoàn tiền sau khi đăng ký",
                        "Chỉ sử dụng cho 1 phương tiện đã đăng ký",
                        "Áp dụng tất cả dịch vụ trong trường",
                        "Đỗ xe miễn phí ngoài giờ từ 22:00 - 06:00"
                    ],
                    "color": "#FFF3E0"
                }
            ]
        },
        {
            "id": "lecturer",
            "name": "GÓI CHO GIẢNG VIÊN",
            "isActive": false,
            "packages": [
                {
                    "id": "lecturer-basic",
                    "name": "GÓI TIẾT KIỆM GV",
                    "isActive": false,
                    "duration": 30,
                    "durationUnit": "ngày",
                    "price": 500000,
                    "savedAmount": 100000,
                    "description": "Gói tiết kiệm dành cho Giảng viên",
                    "benefits": [
                        "Vị trí đỗ xe ưu tiên gần phòng làm việc",
                        "Nhận được ưu đãi đặc biệt từ tất cả dịch vụ trong trường",
                        "Hỗ trợ tìm chỗ đỗ xe ưu tiên qua ứng dụng",
                        "Nhận thêm 90 điểm tích lũy GV-Points"
                    ],
                    "terms": [
                        "Gói nâng cấp có giá trị trong thời gian 90 ngày kể từ ngày thanh toán",
                        "Chỉ áp dụng cho giảng viên có thẻ giảng viên hợp lệ",
                        "Không áp dụng cùng lúc với các gói thành viên khác",
                        "Áp dụng tại tất cả các bãi đỗ xe trong trường"
                    ],
                    "color": "#E8F5E9"
                },
                {
                    "id": "teacher-vip",
                    "name": "GÓI SIÊU CẤP",
                    "isActive": false,
                    "duration": 365,
                    "durationUnit": "ngày",
                    "price": 3500000,
                    "savedAmount": 1000000,
                    "description": "Gói siêu cấp dành cho giảng viên",
                    "benefits": [
                        "Tiết kiệm đến 30% phí gửi xe",
                        "Vị trí đỗ xe VIP dành riêng có tên giảng viên",
                        "Nhận được ưu đãi đặc biệt từ tất cả dịch vụ trong và ngoài trường",
                        "Hỗ trợ giữ chỗ đỗ xe qua ứng dụng với thời gian linh hoạt",
                        "Nhận thêm 365 điểm tích lũy GV-Points",
                        "Miễn phí đỗ xe ngoài giờ và cuối tuần"
                    ],
                    "terms": [
                        "Gói siêu cấp có giá trị trong thời gian 365 ngày kể từ ngày thanh toán",
                        "Chỉ áp dụng cho giảng viên có thẻ giảng viên hợp lệ",
                        "Không áp dụng cùng lúc với các gói thành viên khác",
                        "Áp dụng tại tất cả các bãi đỗ xe trong và khu vực lân cận trường",
                        "Có quyền đỗ xe tại khu vực VIP có biển tên riêng",
                        "Được hỗ trợ đặt chỗ trước qua ứng dụng"
                    ],
                    "color": "#FFF3E0"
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
                    const paramPackageId = route?.params?.activePackageId;
                    if (paramPackageId) {
                        if (isMounted) setCurrentActivePackageId(paramPackageId);
                        await AsyncStorage.setItem('@user_active_membership', paramPackageId);
                    } else {
                        const res = await getUserAccount();
                        const activePkg = res?.DT?.activePackage || res?.data?.DT?.activePackage || res?.DT?.userData?.activePackage;
                        if (isMounted) setActivePkgObj(activePkg);
                        const isCancelled = activePkg?.status === 'CANCELLED' || activePkg?.status === 'CANCELED';
                        const isNotExpired = activePkg?.expiresAt ? new Date(activePkg.expiresAt) >= new Date() : true;
                        if (activePkg && activePkg.packageId && (activePkg.status === 'ACTIVE' || activePkg.status === 'APPROVED' || isCancelled) && isNotExpired) {
                            if (isMounted) setCurrentActivePackageId(activePkg.packageId);
                            await AsyncStorage.setItem('@user_active_membership', activePkg.packageId);
                        } else {
                            if (isMounted) setCurrentActivePackageId(null);
                            await AsyncStorage.removeItem('@user_active_membership');
                        }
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
            const userData = resAcc?.DT || resAcc?.data?.DT;
            const userCode = userData?.userCode || userData?.userData?.userCode;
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
                                if (res && (res.EC === 1 || res.data?.EC === 1)) {
                                    Alert.alert('Thành công', `Đã hủy gói cước thành công!\nGói của bạn vẫn được sử dụng miễn phí đến ngày ${expDateStr || 'hết hạn'}.`);
                                    const freshAcc = await getUserAccount();
                                    const newPkg = freshAcc?.DT?.activePackage || freshAcc?.data?.DT?.activePackage;
                                    setActivePkgObj(newPkg);
                                } else {
                                    Alert.alert('Lỗi', res?.EM || res?.data?.EM || 'Hủy gói thất bại!');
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
                <ScrollView style={styles.content}>
                {/* Membership Type Selection */}
                <View style={styles.typeSelector}>
                    {membershipData.membershipTypes.map((type) => (
                        <TouchableOpacity
                            key={type.id}
                            style={[
                                styles.typeButton,
                                selectedType.id === type.id && styles.selectedTypeButton
                            ]}
                            onPress={() => setSelectedType(type)}
                        >
                            <Text
                                style={[
                                    styles.typeButtonText,
                                    selectedType.id === type.id && styles.selectedTypeButtonText
                                ]}
                            >
                                {type.name}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Package Cards */}
                <View style={styles.packagesContainer}>
                    {selectedType.packages.map((pkg) => {
                        const isPkgActive = currentActivePackageId ? pkg.id === currentActivePackageId : pkg.isActive;
                        const isPkgCancelled = activePkgObj?.status === 'CANCELLED' || activePkgObj?.status === 'CANCELED';
                        const expDateStr = activePkgObj?.expiresAt ? new Date(activePkgObj.expiresAt).toLocaleDateString('vi-VN') : '';

                        return (
                        <TouchableOpacity
                            key={pkg.id}
                            style={[
                                styles.packageCard,
                                { backgroundColor: pkg.color || '#E3F2FD' }
                            ]}
                            onPress={() => setSelectedPackage(pkg)}
                        >
                            {isPkgActive && (
                                <View style={[styles.activeTag, isPkgCancelled && { backgroundColor: '#D97706' }]}>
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
                                <View style={{ marginTop: 10 }}>
                                    {expDateStr ? (
                                        <Text style={{ fontSize: 12, color: '#2E7D32', marginBottom: 6, fontWeight: '600', textAlign: 'center' }}>
                                            Hạn dùng: {expDateStr}
                                        </Text>
                                    ) : null}
                                    <View style={{ flexDirection: 'row', gap: 8 }}>
                                        <TouchableOpacity
                                            style={[styles.registerButton, { backgroundColor: '#2E7D32', flex: 1 }]}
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
                                            <Text style={styles.registerButtonText}>Gia hạn</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[styles.registerButton, { backgroundColor: '#D32F2F', flex: 1 }]}
                                            onPress={handleCancelPackage}
                                        >
                                            <Text style={styles.registerButtonText}>Hủy gói</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            )}
                        </TouchableOpacity>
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
    content: {
        flex: 1,
        padding: 16,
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
        backgroundColor: '#4CAF50',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderTopRightRadius: 12,
        borderBottomLeftRadius: 12,
    },
    activeTagText: {
        color: 'white',
        fontSize: 12,
        fontWeight: '500',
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