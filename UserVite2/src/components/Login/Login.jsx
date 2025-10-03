
import React, { useEffect, useState, useContext } from 'react';
import './Login.scss'
import { Link, useNavigate } from 'react-router-dom';

import { toast } from 'react-toastify';
import { loginEmployee, loginUser } from '../../services/userServices';
import { UserContext } from '../../context/UserContext'
import Footer from '../Footer/Footer';
import { Container, Row, Col, Form, Button } from 'react-bootstrap';
import parkingBackgroundCartoon from '../../resource/img/parkingBackground.jpg'
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { useDispatch, useSelector } from 'react-redux';
import { login } from '../../redux/slice/userSlice';

const Login = (props) => {

    // const { user, loginContext } = useContext(UserContext)
    const user = useSelector(state => state.user)
    const dispatch = useDispatch()


    // console.log('run to login');


    const navigate = useNavigate()

    // const [valueLogin, setValueLogin] = useState("")
    // const [password, setPassword] = useState("")

    // const defaultObjValidInput = {
    //     isValidValueLogin: true,
    //     isValidPassword: true
    // }
    // const [objValidInput, setObjValidInput] = useState(defaultObjValidInput)

    const [userCode, setUserCode] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isValidUserCode, setIsValidUserCode] = useState(true)
    const [isValidPassword, setIsValidPassword] = useState(true)
    const [whoIsLogging, setWhoIsLogging] = useState('Client')


    const handleLogin = async () => {
        setIsValidUserCode(true)
        setIsValidPassword(true)
        if (!userCode) {
            toast.error('Vui lòng điền đầy đủ thông tin')
            setError('Vui lòng điền đầy đủ thông tin')
            setIsValidUserCode(false)
            return;
        }
        if (!password) {
            toast.error('Vui lòng điền đầy đủ thông tin')
            setError('Vui lòng điền đầy đủ thông tin')
            setIsValidPassword(false)
            return;
        }

        // let response =  await loginUser(userCode, password)
        let response = whoIsLogging === 'Client' ? await loginUser(userCode, password, whoIsLogging) : await loginEmployee(userCode, password, whoIsLogging)

        if (response && +response.EC === 1) {
            //session storage
            let groupWithRoles = response.DT.groupWithRoles
            let userData = response.DT.userData
            let token = response.DT.access_token
            let data = {
                isAuthenticated: true,
                token: token,
                account: { groupWithRoles },
                userData: userData,
            }
            // console.log('Data from server login: ', response.DT, '\ndata to set context: ', data);
            toast.success(response.EM)
            localStorage.setItem('jwt', token)
            // await loginContext(data)  //set data cho ben UserContext
            dispatch(login(data));
            navigate("/")
            // 
        }

        if (response && +response.EC !== 1) {
            toast.error(response.EM)
        }
        // } catch (error) {
        //     console.log('Error in Login: ', error);
        // }
    }


    const handlePressEnter = (event) => {
        if (event.code === "Enter" && event.charCode === 13) {
            handleLogin()
        }
    }

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    const moveToEmployeeLogin = () => {
        //dispatch(login('employee'))
        setWhoIsLogging('Employee')
    }

    const moveToUserLogin = () => {
        //dispatch(login('user'))
        setWhoIsLogging('Client')
    }

    useEffect(() => {
        if (user.isAuthenticated) {
            navigate("/")
        }
    }, [user, history]);

    // useEffect(()=>{
    //     if(user && user.isAuthenticated){
    //         navigate('/')   //neu da dang nhap roi thi day ve trang login
    //     }
    // })  //user

    // return (
    // <div className='container'>
    //     <div className='row d-flex justify-content-between'>
    //         <div className='content-left col-xl-6 col-md-0 d-none d-xl-block '>
    //             <p className='h1 text-center title'>LOGIN</p>
    //             <p className='h4 text-center'>Login and authentication app</p>
    //         </div>
    //          <div className='content-right col-xl-6 col-md-12 login-form'>
    //             {/* <form className='login-form' action='' method=''> */}
    //             <div className='login-form'>
    //                 <div className='form-group'>
    //                     <input className={objValidInput.isValidValueLogin ? 'form-control' : 'is-invalid form-control '} placeholder='Email address' 
    //                         value={valueLogin}
    //                         onChange={(event)=>{setValueLogin(event.target.value)}}
    //                     />
    //                 </div><br/><br/>
    //                 <div className='form-group'>
    //                     <input type='password' className={objValidInput.isValidPassword ? 'form-control' : 'is-invalid form-control '} placeholder='Password'
    //                         value={password}
    //                         onChange={(event)=>{setPassword(event.target.value)}}
    //                         onKeyPress={(event)=>handlePressEnter(event)}
    //                     />
    //                 </div><br/><br/>
    //                 <div className='form-group'>
    //                     <button type='button' className='btn btn-primary w-100' onClick={()=>handleLogin()} >Log in</button><br/><br/>
    //                     <button className='btn btn-light w-100'>Forgot password ?</button>
    //                 </div><br/>
    //                 <hr/><br/>
    //                 <div className='form-group'>
    //                     <button type='button' className='btn btn-success w-100' onClick={()=>toRegisterPage()}>
    //                         Create New Account
    //                     </button>
    //                     <button type='button' className='btn btn-light w-100'><Link to='/'>Return to homepage</Link></button>
    //                     {/* <Link to="/register"> </Link>*/}
    //                 </div>
    //             {/* </form> */}
    //             </div>
    //         </div>
    //     </div>
    // </div>
    // )
    if (whoIsLogging === 'Client')
        return (
            <>
                <Container className="my-5" style={{ border: '1px solid black', padding: '2.5%', borderRadius: '16px', backgroundColor: 'white', backgroundImage: `url(${parkingBackgroundCartoon})`, }}>
                    <Row className="justify-content-center">
                        <Col xs={12} sm={8} md={6} lg={4} style={{
                            backgroundColor: 'rgba(255, 255, 255, 0.7)', // Set a semi-transparent white background
                            backdropFilter: 'blur(10px)', // Apply a blur effect
                            margin: 'auto',
                            padding: '2.5%',
                        }}>
                            <h3 className="text-center mb-4">Đăng nhập hệ thống:</h3>

                            <div className="form-group">
                                <input
                                    type="text"
                                    className={`form-control ${isValidUserCode ? '' : 'is-invalid'}`}
                                    placeholder="Nhập mã người dùng:"
                                    onChange={(e) => setUserCode(e.target.value)}
                                    style={{
                                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                        borderRadius: '8px',
                                        padding: '10px 12px',
                                        fontSize: '16px',
                                    }}
                                />
                                {!isValidUserCode && (
                                    <div className="invalid-feedback">
                                        Please enter a valid user code.
                                    </div>
                                )}
                            </div>
                            <div className="form-group" style={{ marginTop: '5%' }}>
                                <div className="password-input-group" style={{ display: 'flex' }}>
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        className={`form-control ${isValidPassword ? '' : 'is-invalid'}`}
                                        placeholder="Nhập mật khẩu:"
                                        onChange={(e) => setPassword(e.target.value)}
                                        style={{
                                            boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                            borderRadius: '8px',
                                            padding: '10px 12px',
                                            fontSize: '16px',
                                            flex: '1',
                                        }}
                                    />
                                    <button
                                        className="btn password-toggle-btn"
                                        onClick={togglePasswordVisibility}
                                        style={{ marginLeft: '8px', boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)' }}
                                    >
                                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                                    </button>
                                </div>
                                {!isValidPassword && (
                                    <div className="invalid-feedback">
                                        Please enter a valid password.
                                    </div>
                                )}
                            </div>

                            {error && (
                                <div className="text-danger">
                                    <span>{error}</span>
                                </div>
                            )}
                            <div style={{
                                textAlign: "left",
                                display: 'flex',
                                marginTop: '5%',
                                // Increase the height a bit more
                            }}>
                                <Button
                                    className="btn btn-primary disabled-btn"
                                    style={{
                                        borderRadius: '2px', // Increase the border radius for a more rounded look

                                        fontSize: '18px', // Increase the font size for better visibility
                                        //Cho phep click
                                        //cursor: 'not-allowed', // Disable cursor when button is disabled
                                        opacity: 0.6, // Reduce opacity when button is disabled
                                        width: '100%', // Make the button fill the container width
                                        height: '10%',
                                        borderStyle: "solid 2px black",
                                        backgroundColor: "blue",
                                        marginTop: "0px",


                                    }}
                                    onClick={() => handleLogin()}
                                >
                                    ĐĂNG NHẬP
                                </Button>
                            </div>
                            <div style={{ display: 'flex' }}>
                                <div style={{ textAlign: "left" }}>
                                    <Button
                                        variant="link"
                                        onClick={() => navigate('/user/forgotPassword')}
                                        block
                                        style={{ fontSize: '14px' }}
                                    >
                                        Quên mật khẩu ?
                                    </Button>
                                    <Button
                                        variant="link"
                                        onClick={() => moveToEmployeeLogin()}
                                        block
                                        style={{ fontSize: '14px' }}
                                    >
                                        Đăng nhập với tư cách nhân viên.
                                    </Button>
                                </div>
                            </div>

                        </Col>
                    </Row>
                </Container>
                {/* <Footer /> */}
            </>
        );
    if (whoIsLogging === 'Employee')
        return (
            <>
                <Container className="my-5" style={{ border: '1px solid black', padding: '2.5%', borderRadius: '16px', backgroundColor: 'white', backgroundImage: `url(${parkingBackgroundCartoon})`, }}>
                    <Row className="justify-content-center">
                        <Col xs={12} sm={8} md={6} lg={4} style={{
                            backgroundColor: 'rgba(255, 255, 255, 0.7)', // Set a semi-transparent white background
                            backdropFilter: 'blur(10px)', // Apply a blur effect
                            margin: 'auto',
                            padding: '2.5%',
                        }}>
                            <h3 className="text-center mb-4">Đăng nhập với tư cách nhân viên:</h3>

                            <div className="form-group">
                                <input
                                    type="text"
                                    placeholder="Nhập mã nhân viên:"
                                    onChange={(e) => setUserCode(e.target.value)}
                                    className={`form-control ${isValidUserCode ? '' : 'is-invalid'}`}
                                    style={{
                                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                        borderRadius: '8px',
                                        padding: '10px 12px',
                                        fontSize: '16px',
                                    }}
                                />
                                {!isValidUserCode && (
                                    <div className="invalid-feedback">
                                        Vui lòng nhập mã nhân viên hợp lệ.
                                    </div>
                                )}
                            </div>

                            <div className="form-group" style={{ marginTop: '5%' }}>
                                <div className="password-input-group" style={{ display: 'flex' }}>
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        className={`form-control ${isValidPassword ? '' : 'is-invalid'}`}
                                        placeholder="Nhập mật khẩu:"
                                        onChange={(e) => setPassword(e.target.value)}
                                        style={{
                                            boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                            borderRadius: '8px',
                                            padding: '10px 12px',
                                            fontSize: '16px',
                                            flex: '1',
                                        }}
                                    />
                                    <button
                                        className="btn password-toggle-btn"
                                        onClick={togglePasswordVisibility}
                                        style={{ marginLeft: '8px', boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)' }}
                                    >
                                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                                    </button>
                                </div>
                                {!isValidPassword && (
                                    <div className="invalid-feedback">
                                        Please enter a valid password.
                                    </div>
                                )}
                            </div>
                            {error && (
                                <div className="text-danger">
                                    <span>{error}</span>
                                </div>
                            )}
                            <div style={{
                                textAlign: "left",
                                display: 'flex',
                                marginTop: '5%',
                                // Increase the height a bit more
                            }}>
                                <Button
                                    className="btn btn-primary disabled-btn"
                                    style={{
                                        borderRadius: '2px', // Increase the border radius for a more rounded look

                                        fontSize: '18px', // Increase the font size for better visibility
                                        //Cho phep click
                                        //cursor: 'not-allowed', // Disable cursor when button is disabled
                                        opacity: 0.6, // Reduce opacity when button is disabled
                                        width: '100%', // Make the button fill the container width
                                        height: '10%',
                                        borderStyle: "solid 2px black",
                                        backgroundColor: "blue",
                                        marginTop: "0px",


                                    }}
                                    onClick={() => handleLogin()}
                                >
                                    ĐĂNG NHẬP
                                </Button>
                            </div>
                            <div style={{ display: 'flex' }}>
                                <div style={{ textAlign: "left" }}>
                                    <Button
                                        variant="link"
                                        onClick={() => navigate('/user/forgotPassword')}
                                        block
                                        style={{ fontSize: '14px' }}
                                    >
                                        Quên mật khẩu ?
                                    </Button>
                                    <Button
                                        variant="link"
                                        onClick={() => moveToUserLogin()}
                                        block
                                        style={{ fontSize: '14px' }}
                                    >
                                        Đăng nhập với tư cách người dùng.
                                    </Button>
                                </div>
                            </div>

                        </Col>
                    </Row>
                </Container>
                {/* <Footer /> */}
            </>
        )
};

export default Login;