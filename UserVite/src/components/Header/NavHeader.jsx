import React, { useEffect, useState, useContext } from 'react';
import './Nav.scss'
import { NavLink, useLocation, Link } from 'react-router-dom';
import { UserContext } from '../../context/UserContext';
import { Container, NavDropdown, Navbar, Nav, Button } from 'react-bootstrap';
import logoIUH from '../../resource/img/logo.png'
import { logoutUser } from '../../services/userServices';
import { toast } from 'react-toastify';
import NavUser from '../Navbar/NavUser';
import { useNavigate } from 'react-router-dom/dist';
import { logout } from '../../redux/slice/userSlice';
import { useDispatch, useSelector } from 'react-redux';


const NavHeader = (props) => {
    // const { user, logoutContext } = useContext(UserContext)
    const user = useSelector(state => state.user)
    // const state = useSelector(state => state);
    const dispatch = useDispatch()
    //    const [isShowNav, setIsShowHeader] = useState(true)
    const location = useLocation()
    const [isLogging, setIsLogging] = useState("false")
    const navigage = useNavigate()

    // console.log('user in context: ', user);

    const handleLogout = async () => {
        let data = await logoutUser()   //clear cookie
        localStorage.removeItem("jwt")  //clear localStorage
        // logoutContext()                 //clear user in context (clear navbar)
        dispatch(logout());
        if (data && +data.EC === 1) { //check tu server
            toast.success('Đã đăng xuất')
            navigage('/login')
        } else {
            toast.error(data.EM)
        }
    }

    useEffect(() => {
        // console.log('re render. Now user is: ', user);
        if (user.isAuthenticated === false) {
            setIsLogging(false)
        }
    }, [user])

    if ((user && user.isAuthenticated === true) || location.pathname === '/')
        return (
            <>
                <Navbar expand="lg" className="bg-body-tertiary header fixed-header">
                    <Container>
                        <Navbar.Brand href="">
                            <div className="logo">
                                {/* <a href="https://iuh.edu.vn/" className="logo-link"> */}
                                <img
                                    className="logo-icon"
                                    src={logoIUH}
                                    alt="LOGO"
                                    data-bs-placement="bottom"
                                    data-bs-toggle="tooltip"
                                    title="Trang chủ nhà trường."
                                />
                                {/* </a> */}
                            </div>
                        </Navbar.Brand>
                        <Navbar.Toggle aria-controls="basic-navbar-nav" />
                        <Navbar.Collapse id="basic-navbar-nav" className="justify-content-center">
                            <div className=" flex-column flex-lg-row align-items-center w-100 justify-content-center">
                                <div className="phone d-flex align-items-center me-lg-4" style={{ fontSize: '16px', marginTop: '2%' }}>
                                    <i className="fa fa-phone" style={{ paddingRight: '8px' }} />
                                    <p className="mb-0">Call us: 0283.8940 390 - ext 838</p>
                                </div>
                                <div className="email d-flex align-items-center" style={{ fontSize: '16px' }}>
                                    <i className="fa fa-envelope" style={{ paddingRight: '8px' }} />
                                    <p className="mb-0">
                                        E-mail: {' '}
                                        {/* <a
                                            href="mailto:csm@iuh.edu.vn"
                                            className="non-activated"
                                            style={{ textDecoration: 'none' }}
                                            data-bs-placement="bottom"
                                            data-bs-toggle="tooltip"
                                            title="Gửi phản hồi cho chúng tôi."
                                        >
                                            csm@iuh.edu.vn
                                        </a> */}
                                        <Link
                                            to={{ pathname: "mailto:csm@iuh.edu.vn" }}
                                            className="non-activated"
                                            style={{ textDecoration: 'none' }}
                                            data-bs-placement="bottom"
                                            data-bs-toggle="tooltip"
                                            title="Gửi phản hồi cho chúng tôi."
                                        >
                                            csm@iuh.edu.vn
                                        </Link>
                                    </p>
                                </div>
                            </div>
                            {(user.isAuthenticated == true) ?
                                <>
                                    <Nav className="ms-auto">
                                        <NavDropdown title={<><i className="fa fa-language"></i> Ngôn ngữ</>} id="basic-nav-dropdown">
                                            <NavDropdown.Item href="">Tiếng Việt</NavDropdown.Item>
                                            <NavDropdown.Item href="">English</NavDropdown.Item>
                                        </NavDropdown>
                                        <NavDropdown title={<span style={{ fontSize: '20px' }}>Xin chào<NavLink to={'/user/info'} style={{ color: 'blue', textDecoration: 'none' }}>
                                            {/* {console.log('check user context data in navheader: ', user)} */}
                                            {user.userData.name ? user.userData.name : user.userData.userData.name}
                                        </NavLink> </span>} id="basic-nav-dropdown">
                                            <NavDropdown.Item>
                                                <NavLink to="/user/info" exact className='nav-link'>Thông tin cá nhân</NavLink>
                                            </NavDropdown.Item>
                                            {/* <NavDropdown.Item href="#action/3.2">
                                                Đổi mật khẩu
                                            </NavDropdown.Item> */}
                                            <NavDropdown.Divider />
                                            <NavDropdown.Item onClick={() => handleLogout()}>
                                                <Button className='btn btn-danger w-100'>ĐĂNG XUẤT</Button>
                                            </NavDropdown.Item>
                                        </NavDropdown>
                                        <Nav.Link href="#link">
                                            <button
                                                type="button"
                                                className="btn"
                                                data-bs-toggle="modal"
                                                data-bs-target="#notifyBox"
                                            >
                                                <i className="fa fa-bell"></i>
                                            </button>
                                        </Nav.Link>
                                    </Nav>
                                </>
                                :
                                <>
                                    {isLogging === true ?
                                        <>

                                        </>
                                        :
                                        <>
                                            <Nav className="ms-lg-auto" style={{ marginRight: '10%' }}>
                                                <Nav.Link href="" className="text-decoration-none text-dark">
                                                    <p className="mb-0">Trang chủ</p>
                                                </Nav.Link>
                                                <Nav.Link href="#gioi-thieu" className="text-decoration-none text-dark">
                                                    <p className="mb-0">Giới thiệu</p>
                                                </Nav.Link>
                                                <NavDropdown title={<><i className="fa fa-language"></i> Ngôn ngữ</>} id="basic-nav-dropdown">
                                                    <NavDropdown.Item href="#tieng-viet">Tiếng Việt</NavDropdown.Item>
                                                    <NavDropdown.Item href="#english">English</NavDropdown.Item>
                                                </NavDropdown>
                                                <Button as={Link} to="/login" variant="primary" onClick={() => setIsLogging(true)}>
                                                    Đăng nhập
                                                </Button>

                                            </Nav>
                                        </>
                                    }
                                    {/* <Nav className="ms-lg-auto" style={{marginRight:'10%'}}>
                                            <Nav.Link href="" className="text-decoration-none text-dark">
                                                <p className="mb-0">Trang chủ</p>
                                            </Nav.Link>
                                            <Nav.Link href="#gioi-thieu" className="text-decoration-none text-dark">
                                                <p className="mb-0">Giới thiệu</p>
                                            </Nav.Link>
                                            <NavDropdown title={<><i className="fa fa-language"></i> Ngôn ngữ</>} id="basic-nav-dropdown">
                                                <NavDropdown.Item href="#tieng-viet">Tiếng Việt</NavDropdown.Item>
                                                <NavDropdown.Item href="#english">English</NavDropdown.Item>
                                            </NavDropdown>
                                            <Nav.Link href="">
                                                <button className="btn btn-primary" onClick={loadLoginScreen}>Đăng nhập</button>
                                            </Nav.Link>
                                        </Nav> */}
                                </>
                            }
                        </Navbar.Collapse>
                    </Container>
                </Navbar>
                <>
                    {(user && user.isAuthenticated === true) ?
                        <>
                            {/* {console.log('check whoIsLogging: ', user?.userData?.Group?.name)} */}
                            <NavUser whoIsLogging={user?.userData?.userData?.Group?.name} />
                        </>
                        :
                        <>
                            {/* {console.log('check user.userData.userData.name in navheader: ', user?.userData)} */}
                        </>
                    }
                </>
            </>
        );
    else {
        return <></>
    }
    // <>

    //         {/* <div className="topnav">
    //             <NavLink to="/" exact>Home</NavLink>
    //             <NavLink to="/users">Users</NavLink>
    //             <NavLink to="/projects">Projects</NavLink>
    //             <NavLink to="/about">About</NavLink>
    //         </div> */}
    //         <div className='nav-header'>
    //             <Navbar bg='header' expand='lg'>
    //                 <Container>
    //                     <Navbar.Brand href='#'>
    //                         <img src={logo} width="30" height="30" className='d-inline-block align-top me-3 logo' alt='LOGO'></img>
    //                         AUTHENTICATION APP
    //                     </Navbar.Brand>
    //                     <Navbar.Toggle aria-controls='basic-navbar-nav'/>
    //                     <Navbar.Collapse id='basic-navbar-nav'>
    //                         <Nav className='me-auto'>
    //                             <NavLink to="/" exact className='nav-link'>Home</NavLink>
    //                             <NavLink to="/users" className='nav-link' >Users</NavLink>
    //                             <NavLink to="/roles" className='nav-link'>Roles</NavLink>
    //                             <NavLink to="/group-role" className='nav-link'>Gán</NavLink>
    //                             <NavLink to="/projects" className='nav-link'>Projects</NavLink>
    //                             <NavLink to="/about" className='nav-link'>About</NavLink>
    //                         </Nav>
    //                         <Nav>
    //                             {user && user.isAuthenticated === true
    //                                 ?
    //                                 <>
    //                                     <Nav.Item className='nav-link'>
    //                                         Welcome {user.account.username} !
    //                                     </Nav.Item>
    //                                     <NavDropdown title="Option" id='basic-nav-dropdown'>
    //                                         <NavDropdown.Item>Change Password</NavDropdown.Item>
    //                                         <NavDropdown.Divider/>
    //                                         <NavDropdown.Item>
    //                                             <span onClick={()=>handleLogout()}>Logout</span>
    //                                         </NavDropdown.Item>
    //                                     </NavDropdown>
    //                                 </>
    //                                 :
    //                                 <>
    //                                     <Link to="/login" className='nav-link' >LOGIN</Link>
    //                                 </>
    //                             }
    //                         </Nav>
    //                     </Navbar.Collapse>
    //                 </Container>
    //             </Navbar>
    //         </div>
    // </>

}

export default NavHeader;