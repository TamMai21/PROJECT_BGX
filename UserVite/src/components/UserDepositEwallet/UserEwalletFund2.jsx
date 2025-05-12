import { Card, Col, Container, Row } from "react-bootstrap";
import Footer from "../../components/Footer/Footer";
import CardCheck from "./CardCheck";
import Button from "react-bootstrap/Button";
import CardMoney from "./CardMoney";
import { useContext, useEffect, useState } from "react";
import Modal from "react-bootstrap/Modal";
import QRCode from "qrcode.react";
import { toast } from "react-toastify";
import { updateUserBalance } from "../../services/userServices";
import { useDispatch, useSelector } from "react-redux";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
import { fetchUserAccount, updateBalance } from "../../redux/slice/userSlice";

const UserEwwalletFund = () => {
    const message = "Thanh toán ví điện tử";
    const user = useSelector(state => state.user)
    const [price, setPrice] = useState(0);
    const [priceUpdate, setPriceUpdate] = useState(0);
    const navigate = useNavigate()
    const dispatch = useDispatch()

    const [showModalWithdraw, setShowModalWithdraw] = useState(false);
    const [selectedCard, setSelectedCard] = useState("");
    const [isSelectedBankMethod, setSelectedBankMethod] = useState(false);
    const [selectedBank, setSelectedBank] = useState("");
    const [qrWithdraw, setQRWithdraw] = useState("");
    const listBankType = [
        "Tài khoản ngân hàng",
        "AGRIBANK",
        "BIDV",
        "VIETCOMBANK",
        "VIETINBANK",
        "ACB",
        "MB",
        "SACOMBANK",
        "TECHCOMBANK",
        "HDBANK",
        "TPBANK",
        "VIB",
        "VPBANK",
    ];

    const [dataReturnFromVNPAY, setDataReturnFromVNPAY] = useState()

    // Thông tin kết quả giao dịch
    const [transactionResult, setTransactionResult] = useState(null);

    // Thông tin khách hàng

    const formatNumber = (num) => {
        // Convert the number to a string, then replace the digits and add dots as thousand separators.
        return num.replace(/\D/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    };

    const handleCardSelect = (cardType) => {
        setSelectedCard(cardType);
        if (listBankType.includes(cardType)) {
            setSelectedBankMethod(true);
        } else {
            setSelectedBankMethod(false);
        }
    };

    const handlePriceSelect = (amount) => {
        setPrice(amount);
    };

    const generatePaymentUrl = (bankAccount) => {
        let accountNumber = "1025841983";
        let bankCode = "VCB";
        const { price, message } = bankAccount;
        return `VietcombankPay://pay?accountNumber=${accountNumber}&bankCode=${bankCode}&amount=${price}&message=${encodeURIComponent(
            message
        )}`;
    };

    const handleSelectBank = () => {
        setSelectedBankMethod(true);
    };

    const handleCloseModalWithdraw = () => {
        setShowModalWithdraw(false);
    };

    const handleShowModalWithdraw = async () => {
        console.log(
            "Data to deposit: \nprice: ",
            price,
            "\nselectedBankMethod: ",
            selectedBank ? selectedBank : "none",
            "\nselectedMethod: ",
            selectedCard, ' data user: ', user
        );

        // Kiểm tra thông tin giao dịch
        if (price <= 0 || !selectedCard || selectedCard === "Tài khoản ngân hàng") {
            toast.error("Hãy chọn đầy đủ thông tin giao dịch");
            return;
        }
        // console.log();

        // Tạo URL với query parameters
        const baseURL = "http://localhost:8888/order/create_payment_url";
        const queryParams = new URLSearchParams({
            amount: price, // Giá trị nạp
            bankCode: selectedBank || "NCB", // Mã ngân hàng (có thể rỗng nếu không chọn)
            language: "vn", // Ngôn ngữ mặc định
        });

        // Mở URL tại đó
        window.location.href = `${baseURL}?${queryParams.toString()}`;

    };

    // Lấy kết quả giao dịch từ URL
    // Thay vì useState
    useEffect(() => {
        console.log('run from 8888');

        const params = new URLSearchParams(window.location.search);
        const resultCode = params.get("code");
        const amount = params.get("amount");
        if (resultCode) {
            setTransactionResult(resultCode);
        }

        // Thông báo kết quả giao dịch nếu resultCode có giá trị
        if (resultCode) {
            if (resultCode === "00") {
                // Cập nhật số tiền giao dịch thành công

                // updateBalance(user.userData.userData.ewalletId, amount);

                dispatch(updateBalance({
                    ewalletId: user.userData.userData.ewalletId,
                    amount: parseInt(amount) / 100
                }));

                setPriceUpdate(amount);

                // Cập nhật lại thông tin user context

                // user.userData.userData.balance += parseInt(amount) / 100;

                // dispatch(fetchUserAccount())
                toast.success("Giao dịch thành công");
                window.location.href = "/user/ewalletInfo";
            } else if (resultCode === null) {
                return;
            } else {
                toast.error("Giao dịch thất bại");
            }
        }
        // Mở về trang chủ của người dùng
        // if (resultCode !== null && amount !== null) {
        //     window.location.href = "/user/ewalletInfo";
        // }
    }, []); // useEffect sẽ chỉ chạy một lần khi component mount

    // // chỉ chạy khi đc redirect từ trang nạp tiền
    // useEffect(() => {
    //     const params = new URLSearchParams(window.location.search);
    //     const status = params.get("status");
    //     const timestamp = params.get("timestamp");
    //     const message = params.get("message");
    //     const amount = params.get("amount"); // nếu có

    //     if (status && timestamp) {
    //         setDataReturnFromVNPAY({
    //             status,
    //             timestamp,
    //             message,
    //         });

    //         if (status === "success") {
    //             toast.success(message || "Nạp tiền thành công!");

    //             if (amount) {
    //                 updateBalance(user.userData.userData.ewalletId, amount);
    //                 setPriceUpdate(amount);
    //                 user.userData.userData.balance += parseInt(amount) / 100;
    //             }
    //         } else {
    //             toast.error(message || "Giao dịch thất bại!");
    //         }
    //     } else {
    //         navigate("/user/ewalletInfo")
    //     }
    // }, []);

    // Hàm cập nhật tiền cho người dùng
    // const updateBalance = async (userEwalletId, amount) => {
    //     const response = await updateUserBalance(userEwalletId, amount);
    //     console.log("response: ", response);
    // };

    return (
        <div>
            {/* Payment info on the left, summary info on the right */}
            <Helmet>
                <title>Nạp tiền vào ví</title>
            </Helmet>
            <Container className="mb-5">
                <Row>
                    <Col xs={9}>
                        <Card>
                            <Card.Body>
                                {/* Payment types */}
                                <h5>
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="24"
                                        height="24"
                                        fill="blue"
                                        className="bi bi-credit-card-2-back-fill me-2"
                                        viewBox="0 0 16 16"
                                    >
                                        <path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5H0zm11.5 1a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h2a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5zM0 11v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1z" />
                                    </svg>
                                    Chọn loại hình thanh toán
                                </h5>
                                <Row>
                                    <Col>
                                        <CardCheck
                                            title="Visa"
                                            icon="https://th.bing.com/th/id/OIP.xVREsbEnxpFwYsgl4hNO7QHaDA?rs=1&pid=ImgDetMain"
                                            content="Thanh toán qua Visa"
                                            onSelect={handleCardSelect}
                                            isSelected={selectedCard === "Visa"}
                                        />
                                    </Col>
                                    <Col>
                                        <CardCheck
                                            title="MasterCard"
                                            icon="https://logos-world.net/wp-content/uploads/2020/09/Mastercard-Logo-2016-2020.png"
                                            content="Thanh toán qua MasterCard"
                                            onSelect={handleCardSelect}
                                            isSelected={selectedCard === "MasterCard"}
                                        />
                                    </Col>
                                    <Col>
                                        <CardCheck
                                            title="Zalopay"
                                            icon="https://th.bing.com/th/id/R.e78081584d98a8fff2bbb26de721a211?rik=jqILHKpgQnAt3g&pid=ImgRaw&r=0"
                                            content="Thanh toán qua Zalopay"
                                            onSelect={handleCardSelect}
                                            isSelected={selectedCard === "Zalopay"}
                                        />
                                    </Col>
                                </Row>
                                <Row className="mt-2">
                                    <Col>
                                        <CardCheck
                                            title="Momo"
                                            icon="https://th.bing.com/th/id/OIP.8A3oGCqKXQ3uYNyfTXyNNgHaHa?w=175&h=180&c=7&r=0&o=5&dpr=2&pid=1.7"
                                            content="Thanh toán qua Momo"
                                            onSelect={handleCardSelect}
                                            isSelected={selectedCard === "Momo"}
                                        />
                                    </Col>
                                    <Col>
                                        <CardCheck
                                            title="JCB"
                                            icon="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR-TJ_yiPGULbS6OV-BcN3ZyVBcFscCPoMkYA&s"
                                            content="Thanh toán thẻ JCB"
                                            onSelect={handleCardSelect}
                                            isSelected={selectedCard === "JCB"}
                                        />
                                    </Col>
                                    <Col>
                                        <CardCheck
                                            title="Tài khoản ngân hàng"
                                            icon="https://th.bing.com/th/id/OIP.ove-pD_jecmo25pl-ewjNAHaEo?rs=1&pid=ImgDetMain"
                                            content="Qua tài khoản ngân hàng"
                                            onSelect={handleCardSelect}
                                            isSelected={selectedCard === "Tài khoản ngân hàng"}
                                        //onClick={handleSelectBank}
                                        />
                                    </Col>
                                </Row>
                                {isSelectedBankMethod === true ? (
                                    <>
                                        <h5 className="mt-3">
                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                width="24"
                                                height="24"
                                                fill="blue"
                                                className="bi bi-credit-card-2-back-fill me-2"
                                                viewBox="0 0 16 16"
                                            >
                                                <path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5H0zm11.5 1a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h2a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5zM0 11v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1z" />
                                            </svg>
                                            Chọn ngân hàng
                                        </h5>
                                        <Row>
                                            <Col>
                                                <CardCheck
                                                    title="AGRIBANK"
                                                    icon="https://th.bing.com/th/id/OIP.t7nA80DwSBEcWqU5JyosggAAAA?pid=ImgDet&w=185&h=185&c=7&dpr=1.3"
                                                    content="Ngân hàng Agribank"
                                                    onSelect={handleCardSelect}
                                                    isSelected={selectedBank === "Agribank"}
                                                />
                                            </Col>
                                            <Col>
                                                <CardCheck
                                                    title="BIDV"
                                                    icon="https://th.bing.com/th/id/OIP.dHXg8YGkrbjIV2LMmJ4ADAAAAA?rs=1&pid=ImgDetMain"
                                                    content="Ngân hàng BIDV"
                                                    onSelect={handleCardSelect}
                                                    isSelected={selectedBank === "BIDV"}
                                                />
                                            </Col>
                                            <Col>
                                                <CardCheck
                                                    title="VIETCOMBANK"
                                                    icon="https://tinnhiemmang.vn/storage/photos/shares/uploads/0_vietcombank.jpg"
                                                    content="Ngân hàng Vietcombank"
                                                    onSelect={handleCardSelect}
                                                    isSelected={selectedBank === "Vietcombank"}
                                                />
                                            </Col>
                                        </Row>
                                        <Row className="mt-2">
                                            <Col>
                                                <CardCheck
                                                    title="VIETINBANK"
                                                    icon="data:image/jpeg;base64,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"
                                                    content="Ngân hàng Vietinbank"
                                                    onSelect={handleCardSelect}
                                                    isSelected={selectedBank === "Vietinbank"}
                                                />
                                            </Col>
                                            <Col>
                                                <CardCheck
                                                    title="ACB"
                                                    icon="https://th.bing.com/th/id/OIP.8-MFTO8FLUheGEt6H7shBQHaHa?rs=1&pid=ImgDetMain"
                                                    content="Ngân hàng ACB"
                                                    onSelect={handleCardSelect}
                                                    isSelected={selectedBank === "ACB"}
                                                />
                                            </Col>
                                            <Col>
                                                <CardCheck
                                                    title="MB"
                                                    icon="https://inkythuatso.com/uploads/images/2021/11/mb-bank-logo-inkythuatso-01-10-09-01-10.jpg"
                                                    content="Ngân hàng quân đội"
                                                    onSelect={handleCardSelect}
                                                    isSelected={selectedBank === "MB"}
                                                    onClick={handleSelectBank}
                                                />
                                            </Col>
                                        </Row>
                                        <Row className="mt-2">
                                            <Col>
                                                <CardCheck
                                                    title="SACOMBANK"
                                                    icon="https://th.bing.com/th/id/R.19f5507b560737cf3667a841f1af9e94?rik=2dmcOzDgnNCD3A&pid=ImgRaw&r=0"
                                                    content="Ngân hàng Sacombank"
                                                    onSelect={handleCardSelect}
                                                    isSelected={selectedBank === "Sacombank"}
                                                />
                                            </Col>
                                            <Col>
                                                <CardCheck
                                                    title="TECHCOMBANK"
                                                    icon="https://vietnamatlantic.vn/wp-content/uploads/2023/09/logo-techconbank-moi-nhat-1.jpg"
                                                    content="Ngân hàng Techcombank"
                                                    onSelect={handleCardSelect}
                                                    isSelected={selectedBank === "Techcombank"}
                                                // iconStyle={{ width: '200px', height: '200px' }}
                                                />
                                            </Col>
                                            <Col>
                                                <CardCheck
                                                    title="HDBANK"
                                                    icon="https://th.bing.com/th/id/OIP.nLpWGj2HOtkJEO42s75mHgHaDp?w=333&h=172&c=7&r=0&o=5&dpr=1.3&pid=1.7"
                                                    content="Ngân hàng HDBank"
                                                    onSelect={handleCardSelect}
                                                    isSelected={selectedBank === "HDBank"}
                                                    onClick={handleSelectBank}
                                                />
                                            </Col>
                                        </Row>
                                        <Row className="mt-2">
                                            <Col>
                                                <CardCheck
                                                    title="TPBANK"
                                                    icon="https://yt3.ggpht.com/a-/AN66SAwJ1CibXx-9Mvo60ELU6ziqBkpfHb0O6Y8SgA=s900-mo-c-c0xffffffff-rj-k-no"
                                                    content="Ngân hàng TPBank"
                                                    onSelect={handleCardSelect}
                                                    isSelected={selectedBank === "TPBank"}
                                                />
                                            </Col>
                                            <Col>
                                                <CardCheck
                                                    title="VIB"
                                                    icon="https://th.bing.com/th/id/OIP.l5M8A_h3eXPgB_zVNJO-rQHaHa?rs=1&pid=ImgDetMain"
                                                    content="Ngân hàng quốc tế"
                                                    onSelect={handleCardSelect}
                                                    isSelected={selectedBank === "VIB"}
                                                />
                                            </Col>
                                            <Col>
                                                <CardCheck
                                                    title="VPBANK"
                                                    icon="https://www.vpbank.com.vn/sites/default/files/logo.jpg"
                                                    content="Ngân hàng VPBank"
                                                    onSelect={handleCardSelect}
                                                    isSelected={selectedBank === "VPBank"}
                                                    onClick={handleSelectBank}
                                                />
                                            </Col>
                                        </Row>
                                    </>
                                ) : (
                                    <></>
                                )}
                                {/* Enter transaction amount */}
                                <h5 className="mt-3">
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="24"
                                        height="24"
                                        fill="blue"
                                        className="bi bi-currency-dollar me-2"
                                        viewBox="0 0 16 16"
                                    >
                                        <path d="M4 10.781c.148 1.667 1.513 2.85 3.591 3.003V15h1.043v-1.216c2.27-.179 3.678-1.438 3.678-3.3 0-1.59-.947-2.51-2.956-3.028l-.722-.187V3.467c1.122.11 1.879.714 2.07 1.616h1.47c-.166-1.6-1.54-2.748-3.54-2.875V1H7.591v1.233c-1.939.23-3.27 1.472-3.27 3.156 0 1.454.966 2.483 2.661 2.917l.61.162v4.031c-1.149-.17-1.94-.8-2.131-1.718zm3.391-3.836c-1.043-.263-1.6-.825-1.6-1.616 0-.944.704-1.641 1.8-1.828v3.495l-.2-.05zm1.591 1.872c1.287.323 1.852.859 1.852 1.769 0 1.097-.826 1.828-2.2 1.939V8.73z" />
                                    </svg>
                                    Nhập số tiền giao dịch
                                </h5>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="500.000"
                                    value={price || ""}
                                    onChange={(e) => {
                                        const formattedPrice = formatNumber(e.target.value);
                                        setPrice(formattedPrice);
                                    }}
                                />
                                <Row className="mt-2">
                                    <Col>
                                        <CardMoney
                                            price="100.000"
                                            onSelect={handlePriceSelect}
                                            isSelected={price === "100.000"}
                                        />
                                    </Col>
                                    <Col>
                                        <CardMoney
                                            price="200.000"
                                            onSelect={handlePriceSelect}
                                            isSelected={price === "200.000"}
                                        />
                                    </Col>
                                    <Col>
                                        <CardMoney
                                            price="500.000"
                                            onSelect={handlePriceSelect}
                                            isSelected={price === "500.000"}
                                        />
                                    </Col>
                                    <Col>
                                        <CardMoney
                                            price="1.000.000"
                                            onSelect={handlePriceSelect}
                                            isSelected={price === "1.000.000"}
                                        />
                                    </Col>
                                </Row>
                                {/* Enter voucher code */}
                                <h5 className="mt-3">
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="24"
                                        height="24"
                                        fill="blue"
                                        className="bi bi-ticket-detailed-fill me-2"
                                        viewBox="0 0 16 16"
                                    >
                                        <path d="M0 4.5A1.5 1.5 0 0 1 1.5 3h13A1.5 1.5 0 0 1 16 4.5v1.57a.506.506 0 0 1-.146.354l-.854.853a1.715 1.715 0 0 0 0 2.446l.854.854a.506.506 0 0 1 .146.353v1.57A1.5 1.5 0 0 1 14.5 13h-13A1.5 1.5 0 0 1 0 11.5v-1.57a.506.506 0 0 1 .146-.354l.854-.853a1.715 1.715 0 0 0 0-2.446L.146 5.854A.506.506 0 0 1 0 5.5v-1zM4 6a.5.5 0 0 0 0 1h8a.5.5 0 0 0 0-1H4z" />
                                    </svg>
                                    Nhập mã giảm giá
                                </h5>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="EW999"
                                />
                            </Card.Body>
                        </Card>
                    </Col>
                    <Col>
                        <Card>
                            <Card.Body>
                                {/* Summary of payment */}
                                <h5>
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="24"
                                        height="24"
                                        fill="blue"
                                        className="bi bi-credit-card-2-front-fill me-2"
                                        viewBox="0 0 16 16"
                                    >
                                        <path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V4zm14 0H2v2h12V4z" />
                                    </svg>
                                    Thông tin giao dịch
                                </h5>
                                <Row>
                                    <div className="form-group">
                                        <div className="inputContainer">
                                            <input
                                                required=""
                                                className="customInput"
                                                type="text"
                                                value={
                                                    new Intl.NumberFormat("vi-VN").format(
                                                        user?.userData?.userData?.balance ?? user?.userData?.balance
                                                    ) + " VND"
                                                }
                                                style={{ textAlign: "right" }}
                                                disabled="true"
                                            />
                                            <label className="inputLabel">Số dư trong ví</label>
                                            <div className="inputUnderline"></div>
                                        </div>
                                    </div>
                                </Row>
                                <Row>
                                    <div className="form-group">
                                        <div className="inputContainer">
                                            <input
                                                required=""
                                                className="customInput"
                                                type="text"
                                                value={selectedCard}
                                                style={{ textAlign: "right" }}
                                                disabled="true"
                                            />
                                            <label className="inputLabel">Thanh toán qua</label>
                                            <div className="inputUnderline"></div>
                                        </div>
                                    </div>
                                </Row>
                                <Row>
                                    <div className="form-group">
                                        <div className="inputContainer">
                                            <input
                                                required=""
                                                className="customInput"
                                                type="text"
                                                value={price}
                                                style={{ textAlign: "right" }}
                                                disabled="true"
                                            />
                                            <label className="inputLabel">Số tiền giao dịch</label>
                                            <div className="inputUnderline"></div>
                                        </div>
                                    </div>
                                </Row>
                                <Row>
                                    <div className="form-group">
                                        <div className="inputContainer">
                                            <input
                                                required=""
                                                className="customInput"
                                                type="text"
                                                value={"Miễn phí"}
                                                style={{ textAlign: "right" }}
                                                disabled="true"
                                            />
                                            <label className="inputLabel">Phí giao dịch</label>
                                            <div className="inputUnderline"></div>
                                        </div>
                                    </div>
                                </Row>
                                <Row>
                                    <div className="form-group">
                                        <div className="inputContainer">
                                            <input
                                                required=""
                                                className="customInput"
                                                type="text"
                                                value={"Không có"}
                                                style={{ textAlign: "right" }}
                                                disabled="true"
                                            />
                                            <label className="inputLabel">Khấu trừ</label>
                                            <div className="inputUnderline"></div>
                                        </div>
                                    </div>
                                </Row>
                                <Row>
                                    <div className="form-group">
                                        <div className="inputContainer">
                                            <input
                                                required=""
                                                className="customInput"
                                                type="text"
                                                value={price}
                                                style={{ textAlign: "right" }}
                                                disabled="true"
                                            />
                                            <label className="inputLabel">Tổng thanh toán</label>
                                            <div className="inputUnderline"></div>
                                        </div>
                                    </div>
                                </Row>
                                <div className="d-grid gap-2">
                                    <Button
                                        variant="light"
                                        size="lg"
                                        style={{
                                            color: "blue",
                                        }}
                                        onClick={handleShowModalWithdraw}
                                    >
                                        <span style={{ fontWeight: "bold", fontSize: "18px" }}>
                                            Xác nhận
                                        </span>
                                    </Button>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>

                {/* Model xác nhận */}
                <Modal show={showModalWithdraw} onHide={handleCloseModalWithdraw}>
                    <Modal.Header closeButton>
                        <Modal.Title>Xác nhận giao dịch</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <p className="h5 text-center">QUét mã QR để thanh toán</p>
                        <QRCode value={generatePaymentUrl({ price, message })} size={256} />
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseModalWithdraw}>
                            Hủy
                        </Button>
                        <Button variant="primary" onClick={handleCloseModalWithdraw}>
                            Xác nhận
                        </Button>
                    </Modal.Footer>
                </Modal>
            </Container>
            <Footer />
        </div>
    );
};

export default UserEwwalletFund;
