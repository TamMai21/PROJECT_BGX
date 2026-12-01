import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import { PAYMENT_URL } from '@env';

const VNPAY_BASE_URL = (PAYMENT_URL && PAYMENT_URL !== 'undefined') ? PAYMENT_URL : 'https://smartpark.cellvany.id.vn';
const RETURN_URL = `${VNPAY_BASE_URL}/order/vnpay_return`;

const VnPayModal = ({ visible, orderId, amount, orderInfo, onClose }) => {
    const insets = useSafeAreaInsets();
    const [paymentUrl, setPaymentUrl] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [webViewLoading, setWebViewLoading] = useState(false);

    const queryParams = new URLSearchParams({
        amount: amount,
        bankCode: "NCB",
        language: "vn",
        platform: "mobile"
    });
    const baseURL = `${VNPAY_BASE_URL}/order/create_payment_url_v2`;

    useEffect(() => {
        if (!visible) {
            setPaymentUrl(null);
            setError(null);
            return;
        }

        setLoading(true);
        setError(null);
        console.log('Request URL:', `${baseURL}?${queryParams.toString()}`);
        axios.get(`${baseURL}?${queryParams.toString()}`, { withCredentials: true })
            .then(res => {
                let url = res.data?.data?.vnpUrl;
                if (url) {
                    if (url.startsWith('http://') && !url.includes('localhost') && !url.includes('127.0.0.1') && !url.includes('192.168.')) {
                        url = url.replace('http://', 'https://');
                    }
                    setPaymentUrl(url);
                } else {
                    setError('Không thể tạo liên kết thanh toán');
                }
            })
            .catch(err => {
                console.error('Payment URL error:', err);
                setError(err.message || 'Đã có lỗi xảy ra');
            })
            .finally(() => setLoading(false));
    }, [visible]);

    const handleClose = () => {
        setPaymentUrl(null);
        setError(null);
        if (onClose) {
            onClose({ success: false, cancelled: true });
        }
    };

    const onMessage = (event) => {
        const data = JSON.parse(event.nativeEvent.data);
        onClose(data);
    };

    const formatCurrency = (value) => {
        if (!value) return '0 đ';
        return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + ' đ';
    };

    const paddingTopHeader = insets.top > 0 ? insets.top + 6 : (Platform.OS === 'ios' ? 48 : 12);

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
            <View style={styles.container}>
                {/* Header */}
                <View style={[styles.header, { paddingTop: paddingTopHeader }]}>
                    <TouchableOpacity 
                        style={styles.closeButton}
                        onPress={handleClose}
                        activeOpacity={0.6}
                        hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                    >
                        <Ionicons name="close" size={26} color="#1F2937" />
                    </TouchableOpacity>
                    <View style={styles.headerCenter}>
                        <View style={styles.vnpayLogo}>
                            <Text style={styles.vnpayLogoText}>VNPAY</Text>
                        </View>
                        <Text style={styles.title}>Thanh toán an toàn</Text>
                    </View>
                    <View style={styles.closeButton} />
                </View>

                {/* Amount Info */}
                {amount && (
                    <View style={styles.amountContainer}>
                        <Text style={styles.amountLabel}>Số tiền thanh toán</Text>
                        <Text style={styles.amountValue}>{formatCurrency(amount)}</Text>
                        {orderInfo && (
                            <Text style={styles.orderInfo}>{orderInfo}</Text>
                        )}
                    </View>
                )}

                {/* Content */}
                <View style={styles.content}>
                    {loading ? (
                        <View style={styles.loadingContainer}>
                            <View style={styles.loadingBox}>
                                <ActivityIndicator size="large" color="#667eea" />
                                <Text style={styles.loadingText}>Đang kết nối đến VNPAY...</Text>
                                <Text style={styles.loadingSubtext}>Vui lòng đợi trong giây lát</Text>
                            </View>
                        </View>
                    ) : error ? (
                        <View style={styles.errorContainer}>
                            <View style={styles.errorBox}>
                                <View style={styles.errorIconContainer}>
                                    <MaterialIcons name="error-outline" size={48} color="#f5576c" />
                                </View>
                                <Text style={styles.errorTitle}>Không thể kết nối</Text>
                                <Text style={styles.errorMessage}>{error}</Text>
                                <TouchableOpacity 
                                    style={styles.retryButton}
                                    onPress={() => {
                                        setLoading(true);
                                        setError(null);
                                        axios.get(`${baseURL}?${queryParams.toString()}`, { withCredentials: true })
                                            .then(res => {
                                                const url = res.data?.data?.vnpUrl;
                                                if (url) {
                                                    setPaymentUrl(url);
                                                } else {
                                                    setError('Không thể tạo liên kết thanh toán');
                                                }
                                            })
                                            .catch(err => {
                                                setError(err.message || 'Đã có lỗi xảy ra');
                                            })
                                            .finally(() => setLoading(false));
                                    }}
                                >
                                    <MaterialIcons name="refresh" size={22} color="white" />
                                    <Text style={styles.retryButtonText}>Thử lại</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ) : paymentUrl ? (
                        <View style={styles.webViewContainer}>
                            {webViewLoading && (
                                <View style={styles.webViewLoading}>
                                    <ActivityIndicator size="large" color="#667eea" />
                                    <Text style={styles.webViewLoadingText}>Đang tải trang thanh toán...</Text>
                                </View>
                            )}
                            <WebView
                                source={{ uri: paymentUrl }}
                                originWhitelist={['*']}
                                mixedContentMode="always"
                                allowsInlineMediaPlayback={true}
                                onMessage={onMessage}
                                onNavigationStateChange={(navState) => {
                                    const { url } = navState;
                                    console.log('WebView Nav State:', url);
                                    if (url.includes('vnpay_return_gateway') || url.includes('code=00') || url.includes('vnp_ResponseCode=00')) {
                                        if (url.includes('vnp_ResponseCode=00') || url.includes('code=00')) {
                                            if (onClose) onClose({ success: true, amount: amount });
                                        } else if (url.includes('vnp_ResponseCode=24') || url.includes('code=24')) {
                                            if (onClose) onClose({ success: false, cancelled: true });
                                        }
                                    }
                                }}
                                startInLoadingState={false}
                                onLoadStart={() => setWebViewLoading(true)}
                                onLoadEnd={() => setWebViewLoading(false)}
                                style={styles.webView}
                                javaScriptEnabled
                                domStorageEnabled
                                thirdPartyCookiesEnabled
                            />
                        </View>
                    ) : null}
                </View>

                {/* Security Badge */}
                <View style={styles.footer}>
                    <MaterialIcons name="lock" size={16} color="#56ab2f" />
                    <Text style={styles.footerText}>
                        Giao dịch được bảo mật bởi VNPAY
                    </Text>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FD',
    },
    header: {
        backgroundColor: 'white',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    closeButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerCenter: {
        flex: 1,
        alignItems: 'center',
    },
    vnpayLogo: {
        backgroundColor: '#0066CC',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 6,
        marginBottom: 4,
    },
    vnpayLogoText: {
        color: 'white',
        fontSize: 14,
        fontWeight: '800',
        letterSpacing: 1,
    },
    title: {
        fontSize: 13,
        fontWeight: '600',
        color: '#6B7280',
    },
    amountContainer: {
        backgroundColor: 'white',
        padding: 20,
        marginHorizontal: 16,
        marginTop: 16,
        borderRadius: 16,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    amountLabel: {
        fontSize: 14,
        color: '#8F92A1',
        marginBottom: 8,
        fontWeight: '500',
    },
    amountValue: {
        fontSize: 32,
        fontWeight: '700',
        color: '#1A1A2E',
        letterSpacing: 1,
    },
    orderInfo: {
        fontSize: 13,
        color: '#6B7280',
        marginTop: 8,
        textAlign: 'center',
    },
    content: {
        flex: 1,
        marginTop: 16,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    loadingBox: {
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 40,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 4,
    },
    loadingText: {
        marginTop: 20,
        fontSize: 16,
        fontWeight: '600',
        color: '#1A1A2E',
    },
    loadingSubtext: {
        marginTop: 8,
        fontSize: 13,
        color: '#8F92A1',
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    errorBox: {
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 32,
        alignItems: 'center',
        maxWidth: 400,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 4,
    },
    errorIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#FEE2E2',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    errorTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1A1A2E',
        marginBottom: 8,
    },
    errorMessage: {
        fontSize: 14,
        color: '#6B7280',
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 20,
    },
    retryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#667eea',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 12,
        shadowColor: '#667eea',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    retryButtonText: {
        color: 'white',
        fontSize: 15,
        fontWeight: '700',
        marginLeft: 8,
    },
    webViewContainer: {
        flex: 1,
        backgroundColor: 'white',
        marginHorizontal: 16,
        marginBottom: 16,
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    webView: {
        flex: 1,
        backgroundColor: 'white',
    },
    webViewLoading: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'white',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1,
    },
    webViewLoadingText: {
        marginTop: 16,
        fontSize: 14,
        color: '#8F92A1',
        fontWeight: '500',
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        backgroundColor: 'white',
        borderTopWidth: 1,
        borderTopColor: '#E5E7EB',
    },
    footerText: {
        marginLeft: 8,
        fontSize: 13,
        color: '#6B7280',
        fontWeight: '500',
    },
});

export default VnPayModal;
