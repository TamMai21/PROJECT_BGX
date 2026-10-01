import React, { useEffect, useState } from 'react';
import './Login.scss';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { loginEmployee } from '../../services/userServices';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { useDispatch, useSelector } from 'react-redux';
import { login } from '../../redux/slice/userSlice';
import { toAuthState } from '../../dto/auth.dto';
import Footer from '../Footer/Footer';
import logoIUH from '../../image/Logo_IUH.png';

const Login = () => {
    const user = useSelector(state => state.user);
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [userCode, setUserCode] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isValidUserCode, setIsValidUserCode] = useState(true);
    const [isValidPassword, setIsValidPassword] = useState(true);

    const handleLogin = async () => {
        setIsValidUserCode(true);
        setIsValidPassword(true);

        if (!userCode.trim()) {
            toast.error('Vui lÃ²ng nháº­p mÃ£ ngÆ°á»i dÃ¹ng!');
            setIsValidUserCode(false);
            return;
        }
        if (!password.trim()) {
            toast.error('Vui lÃ²ng nháº­p máº­t kháº©u!');
            setIsValidPassword(false);
            return;
        }

        try {
            const response = await loginEmployee(userCode, password, 'Employee');

            const authState = toAuthState(response, 'user');
            if (authState) {
                toast.success(response.message || response.message || 'Đăng nhập thành công!');
                dispatch(login(authState));
                navigate('/employee/parking-lots');
            } else if (response?.error || response?.message) {
                toast.error(response?.error?.message || response.message);
            }
        } catch (err) {
            toast.error('ÄÄƒng nháº­p tháº¥t báº¡i. Vui lÃ²ng kiá»ƒm tra láº¡i káº¿t ná»‘i!');
        }
    };

    const handlePressEnter = (event) => {
        if (event.key === 'Enter') {
            handleLogin();
        }
    };

    useEffect(() => {
        if (user && user.isAuthenticated) {
            navigate("/employee/parking-lots");
        }
    }, [user, navigate]);

    return (
        <div className="login-page-wrapper">
            <div className="login-card">
                <div className="row g-0">
                    {/* Hero Brand Side */}
                    <div className="col-lg-5 login-hero-side d-none d-lg-flex">
                        <div>
                            <div className="hero-badge">
                                <img src={logoIUH} alt="Logo IUH" style={{ height: 22, width: 'auto', background: '#fff', borderRadius: 4, padding: '2px 4px' }} />
                                IUH Parking
                            </div>
                            <h2>Há»‡ Thá»‘ng Quáº£n LÃ½ BÃ£i Xe ThÃ´ng Minh</h2>
                            <p>
                                Giáº£i phÃ¡p gá»­i xe tá»± Ä‘á»™ng tÃ­ch há»£p nháº­n diá»‡n biá»ƒn sá»‘ AI, tháº» RFID vÃ  thanh toÃ¡n vÃ­ Ä‘iá»‡n tá»­ nhanh chÃ³ng.
                            </p>
                            <div className="feature-list">
                                <div className="feature-item">
                                    <i className="bi bi-check-circle-fill"></i>
                                    <span>Tra cá»©u tÃ¬nh tráº¡ng chá»— Ä‘á»— thá»i gian thá»±c</span>
                                </div>
                                <div className="feature-item">
                                    <i className="bi bi-check-circle-fill"></i>
                                    <span>Quáº£n lÃ½ phÆ°Æ¡ng tiá»‡n & lá»‹ch sá»­ ra vÃ o</span>
                                </div>
                                <div className="feature-item">
                                    <i className="bi bi-check-circle-fill"></i>
                                    <span>Thanh toÃ¡n tá»± Ä‘á»™ng báº±ng vÃ­ Ä‘iá»‡n tá»­</span>
                                </div>
                            </div>
                        </div>
                        <div className="mt-4 small opacity-75">
                            TrÆ°á»ng Äáº¡i há»c CÃ´ng nghiá»‡p TP.HCM - IUH
                        </div>
                    </div>

                    {/* Form Side */}
                    <div className="col-lg-7 login-form-side">
                        <div className="form-title">
                            <h4>ÄÄƒng nháº­p NhÃ¢n viÃªn</h4>
                            <p>Nháº­p thÃ´ng tin tÃ i khoáº£n Ä‘á»ƒ truy cáº­p há»‡ thá»‘ng bÃ£i xe</p>
                        </div>

                        <form onSubmit={(e) => { e.preventDefault(); handleLogin(); }}>
                            <div className="form-group-custom">
                                <label>MÃ£ tÃ i khoáº£n (User Code / MÃ£ SV)</label>
                                <div className="input-wrapper">
                                    <i className="bi bi-person input-icon"></i>
                                    <input
                                        type="text"
                                        className={isValidUserCode ? '' : 'is-invalid'}
                                        placeholder="Nháº­p mÃ£ nhÃ¢n viÃªn"
                                        value={userCode}
                                        onChange={(e) => setUserCode(e.target.value)}
                                        onKeyDown={handlePressEnter}
                                        autoComplete="username"
                                    />
                                </div>
                            </div>

                            <div className="form-group-custom">
                                <label>Máº­t kháº©u</label>
                                <div className="input-wrapper">
                                    <i className="bi bi-lock input-icon"></i>
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        className={isValidPassword ? '' : 'is-invalid'}
                                        placeholder="Nháº­p máº­t kháº©u cá»§a báº¡n..."
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        onKeyDown={handlePressEnter}
                                        autoComplete="current-password"
                                    />
                                    <button
                                        type="button"
                                        className="password-toggle"
                                        onClick={() => setShowPassword(!showPassword)}
                                    >
                                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                                    </button>
                                </div>
                            </div>

                            <button type="submit" className="btn-login-submit mt-3">
                                ÄÄ‚NG NHáº¬P Há»† THá»NG
                            </button>
                        </form>

                        <div className="login-footer-links">
                            <Link to="/employee/forgot-password">QuÃªn máº­t kháº©u?</Link>
                            <Link to="/employee/parking-lots">Vá» trang chá»§</Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
