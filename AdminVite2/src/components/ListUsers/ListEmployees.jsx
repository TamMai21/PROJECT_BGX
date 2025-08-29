import React, { useContext, useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Form, Button, Row, Col, Image, OverlayTrigger, Tooltip } from 'react-bootstrap';
import { FaEdit, FaEye, FaEyeSlash, FaTrash, FaWrench, FaQuestionCircle, FaUsers, FaSearch, FaPlus, FaTimes, FaUserPlus, FaFileUpload, FaInfoCircle } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import './Manage.scss'
import parkingBackgroundCartoon from '../../resource/img/parkingBackground.jpg'
import _ from 'lodash';
import { addListEmployees, addListUsers, addNewAEmployee, deleteListUsers, deleteUser, fetchAllEmployees, fetchAllParkingLot, fetchUser, fetchUserByUserCode, updateUserInfo } from '../../services/adminService'
import ReactPaginate from 'react-paginate';
import { toast } from 'react-toastify';
import { AdminContext } from '../../context/AdminContext';
import { useSelector } from 'react-redux';


const ListEmployees = (props) => {

    const admin = useSelector(state => state.admin)

    let validInputDefault = {
        userCode: true,
        name: true,
        gender: true,
        phoneNumber: true,
        email: true,
    }

    let validInputEditDefault = {
        userCode: true,
        name: true,
        phoneNumber: true,
        email: true,
        gender: true,
        dateOfBirth: true,
        address: true,
        password: true,
        repassword: true,
    }

    let defaultDataToAdd = {
        userCode: '',
        name: '',
        gender: '',
        phoneNumber: '',
        email: '',
        accountPassword: '123123123',
        parkingLotId: 1
    }

    let defaultDataToEdit = {
        userCode: '',
        name: '',
        phoneNumber: '',
        email: '',
        gender: '',
        dateOfBirth: '',
        address: '',
        password: '',
        repassword: '',
    }

    const [password, setPassword] = useState('');
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false)
    const [showEditModal, setShowEditModal] = useState(false)
    const [confirmDelete, setShowConfirmdelete] = useState(false);
    const [isSaveDisabled, setIsSaveDisabled] = useState(true)
    const [userData, setUserData] = useState(defaultDataToAdd)
    const [validInput, setValidInput] = useState(validInputDefault)
    const fileInputRef = useRef(null)
    const [fileUsers, setFileUsers] = useState()

    //state edit
    const [dataDetail, setDataDetail] = useState({})
    const [userDataEdit, setUserDataEdit] = useState(defaultDataToEdit)
    const [validInputEdit, setValidInputEdit] = useState(validInputEditDefault)
    const [isSaveEditDisabled, setIsSaveEditDisabled] = useState(true)
    const [showPassword, setShowPassword] = useState(false)
    const [showRePassword, setShowRePassword] = useState(false)

    //state delete
    const [listUsersToDelete, setListUsersToDelete] = useState([])
    const [checkedItems, setCheckedItems] = useState({});

    //state find
    const [userCodeToFind, setUserCodeToFind] = useState('')


    //state pagination
    const [currentPage, setCurrentPage] = useState(1)
    const [currentLimit, setCurrentLimit] = useState(10)
    const [listUsers, setListUsers] = useState([])
    const [totalPages, setTotalPages] = useState(0)

    //state parkinglot
    const [parkingLots, setParkingLots] = useState([])

    const renderTooltip = (props) => (
        <Tooltip id="button-tooltip" {...props}>
            <p>Dưới đây là danh sách khu giữ xe tương ứng với mã khu:</p><br />
            {/* <table className="table w-100">
                <thead>
                    <tr>
                        <th>STT</th>
                        <th>Mã khu</th>
                        <th>Vị trí & mô tả</th>
                    </tr>
                </thead>
                <tbody>
                    { (parkingLots && parkingLots.length > 0) &&
                        <>
                            {parkingLots.map((item, index)=>{
                                return (
                                    <tr>
                                        <td>{index + 1}</td>
                                        <td>{item.parkingLotName}</td>
                                        <td>{item.description}</td>
                                    </tr>
                                )
                            })}
                        </>
                    }
                </tbody>
            </table> */}
            {(parkingLots && parkingLots.length > 0) &&
                <>
                    {parkingLots.map((item, index) => {
                        return (
                            <>
                                <div>
                                    <p>{item.parkingLotName} : {item.description}</p>
                                </div>
                            </>
                        )
                    })}
                </>
            }
        </Tooltip>
    );

    const handleAddUserToListToDelete = (userCode, dataUser) => {
        const isChecked = !checkedItems[userCode];
        setCheckedItems(prevCheckedItems => ({
            ...prevCheckedItems,
            [userCode]: isChecked
        }));

        if (isChecked) {
            setListUsersToDelete(prevSelectedUsers => [...prevSelectedUsers, dataUser]);
        } else {
            setListUsersToDelete(prevSelectedUsers => prevSelectedUsers.filter(user => user.userCode !== userCode));
        }
    };

    const handleOnchangeInput = (value, name) => {
        let _userData = _.cloneDeep(userData)
        _userData[name] = value
        setUserData(_userData)

        if (_userData.userCode === '' && _userData.name === '' && _userData.gender === '' && _userData.phoneNumber === '' && _userData.email === '')
            setIsSaveDisabled(true)
        else
            setIsSaveDisabled(false)
    }

    const handleOnchangeInputEdit = (value, name) => {
        let _userDataEdit = _.cloneDeep(userDataEdit)
        _userDataEdit[name] = value
        setUserDataEdit(_userDataEdit)

        //if(_userDataEdit.userCode === '' && _userDataEdit.name == '' && _userDataEdit.phoneNumber === '' && _userDataEdit.email === '' && ) 
        if (_userDataEdit === defaultDataToEdit) {
            setIsSaveEditDisabled(true)
        } else {
            setIsSaveEditDisabled(false)
        }

    }

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword)
    }

    const toggleRePasswordVisibility = () => {
        setShowRePassword(!showRePassword)
    }

    const handlePasswordChange = (event) => {
        setPassword(event.target.value);
    };

    const isEmptyInputEdit = () => {
        setValidInputEdit(validInputEditDefault)
        let field = ['userCode', 'name', 'phoneNumber', 'email', 'gender', 'dateOfBirth', 'address', 'password', 'repassword',]
        let check = true;
        for (let i = 0; i < field.length; i++) {
            if (!userDataEdit[field[i]]) {
                let _validInputEdit = _.cloneDeep(validInputEditDefault)
                _validInputEdit[field[i]] = false
                setValidInputEdit(_validInputEdit)
                toast.error(`${field[i]} is empty.`)
                check = false;
                break;
            }
        }
        return check;
    }

    const isAldult = (birthDateString) => {
        // Chuyển chuỗi ngày thành đối tượng Date
        const birthDate = new Date(birthDateString);

        // Lấy ngày hiện tại
        const today = new Date();

        // Lấy năm, tháng, ngày từ ngày sinh
        const birthYear = birthDate.getFullYear();
        const birthMonth = birthDate.getMonth();
        const birthDay = birthDate.getDate();

        // Tính tuổi
        let age = today.getFullYear() - birthYear;

        // Kiểm tra xem đã qua sinh nhật năm nay chưa
        const hasHadBirthdayThisYear = today.getMonth() > birthMonth ||
            (today.getMonth() === birthMonth && today.getDate() >= birthDay);

        // Nếu chưa qua sinh nhật năm nay thì giảm tuổi đi 1
        if (!hasHadBirthdayThisYear) {
            age--;
        }

        // Kiểm tra tuổi có đủ 18 không
        return age >= 18;
    }


    const isValidValueEdit = () => {
        const regexCode = /^NV\d{6}$/
        // const regexFullName = 
        const regexPhone = /^0\d{9}$/
        const regexEmail = /^[a-zA-Z0-9!#$%&'*+/=?^_`{|}~.-]{5,16}@gmail\.com$/;
        const regexPwd = /^[\s\S]{7,16}$/;

        if (regexCode.test(userDataEdit['userCode']) === false) {
            toast.error('Mã không hợp lệ.')
            setValidInputEdit({ ...validInputEditDefault, userCode: false })
            return false;
        } else {
            setValidInputEdit({ ...validInputEditDefault, userCode: true })
        }

        if (regexPhone.test(userDataEdit['phoneNumber']) === false) {
            toast.error('Số điện thoại không hợp lệ.')
            setValidInputEdit({ ...validInputEditDefault, phoneNumber: false })
            return false;
        } else {
            setValidInputEdit({ ...validInputEditDefault, phoneNumber: true })
        }


        if (regexEmail.test(userDataEdit['email']) === false) {
            toast.error('Email không hợp lệ.')
            setValidInputEdit({ ...validInputEditDefault, email: false })
            return false;
        } else {
            setValidInputEdit({ ...validInputEditDefault, email: true })
        }



        if (userDataEdit['gender'] === '') {
            toast.error('Không được bỏ trống')
            setValidInputEdit({ ...validInputEditDefault, gender: false })
            return false
        } else {
            setValidInputEdit({ ...validInputEditDefault, gender: true })
        }


        if (!isAldult(userDataEdit['dateOfBirth'])) {
            toast.error('Bạn phải đủ 18 tuổi trở lên để sử dụng dịch vụ này.')
            setValidInputEdit({ ...validInputEditDefault, dateOfBirth: false })
            return false
        } else {
            setValidInputEdit({ ...validInputEditDefault, dateOfBirth: true })
        }


        if (regexPwd.test(userDataEdit['password']) === false) {
            toast.error('Mật khẩu không hợp lệ.')
            setValidInputEdit({ ...validInputEditDefault, password: false })
            return false;
        } else {
            setValidInputEdit({ ...validInputEditDefault, password: true })
        }


        if (userDataEdit['password'] !== userDataEdit['repassword']) {
            toast.error('Mật khẩu không khớp.')
            setValidInputEdit({ ...validInputEditDefault, password: false, repassword: false })
            return false;
        } else {
            setValidInputEdit({ ...validInputEditDefault, password: true, repassword: true })
        }


        return true;
    }

    //add
    const isEmptyInput = () => {
        setValidInput(validInputDefault)
        let field = ['userCode', 'name', 'gender', 'phoneNumber', 'email']
        let check = true;
        for (let i = 0; i < field.length; i++) {
            if (!userData[field[i]]) {
                let _validInput = _.cloneDeep(validInputDefault)
                _validInput[field[i]] = false
                setValidInput(_validInput)
                toast.error(`${field[i]} is empty.`)
                check = false;
                break;
            }
        }
        return check;
    }

    const isValidValue = () => {
        const regexCode = /^NV\d{6}$/
        // const regexFullName = 
        const regexPhone = /^0\d{9}$/
        const regexEmail = /^[a-zA-Z0-9!#$%&'*+/=?^_`{|}~.-]{5,16}@gmail\.com$/;

        if (regexCode.test(userData['userCode']) === false) {
            toast.error('Mã không hợp lệ.')
            setValidInput({ ...validInputDefault, userCode: false })
            return false;
            // }else if(userData['userCode'] === ''){
            //     toast.error('Không được bỏ trống.')
            //     setValidInput({...validInputDefault, userCode: false})
            //     return false;
        } else {
            setValidInput({ ...validInputDefault, userCode: true })
        }

        // if(userData['name'] === ''){
        //     toast.error('Không được bỏ trống.')
        //     setValidInput({...validInputDefault, name: false})
        //     return false
        // }else{
        //     setValidInput({...validInputDefault, name: true})
        // }

        if (userData['gender'] === '') {
            toast.error('Không được bỏ trống')
            setValidInput({ ...validInputDefault, gender: false })
            return false
        } else {
            setValidInput({ ...validInputDefault, gender: true })
        }

        if (regexPhone.test(userData['phoneNumber']) === false) {
            toast.error('Số điện thoại không hợp lệ.')
            setValidInput({ ...validInputDefault, phoneNumber: false })
            return false;
            // }else if(userData['phoneNumber'] === ''){
            //     toast.error('Không được bỏ trống.')
            //     setValidInput({...validInputDefault, phoneNumber: false})
            //     return false;
        } else {
            setValidInput({ ...validInputDefault, phoneNumber: true })
        }


        if (regexEmail.test(userData['email']) === false) {
            toast.error('Email không hợp lệ.')
            setValidInput({ ...validInputDefault, email: false })
            return false;
            // }else if(userData['email'] === ''){
            //     toast.error('Không được bỏ trống.')
            //     setValidInput({...validInputDefault, email: false})
            //     return false;
        } else {
            setValidInput({ ...validInputDefault, email: true })
        }

        return true;
    }


    //handle event

    const handleAddUser = async () => {
        let check = isEmptyInput() && isValidValue()
        if (check) {
            console.log('check data to add: ', userData);
            //setShowAddModal(false); // Close the modal after action
            //setUserData(defaultDataToAdd)
            let response = await addNewAEmployee(userData)
            if (response && +response.EC === 1) {
                toast.success(response.EM)
                setShowAddModal(false)
                setUserData(defaultDataToAdd)
                await fetchListUsers()
            } else {
                toast.error(response.EM)
            }
        }
    };

    const handleAddListUsers = async () => {
        // const fileInput = fileInputRef.current;
        // if (!fileInput || !fileInput.files.length) {
        //     toast.error('Hãy chọn file thích hợp.')
        //     return;
        // }
        const formData = new FormData()
        formData.append('file', fileUsers)
        let response = await addListEmployees(formData)
        console.log('run here');
        console.log('response: ', response);
        if (response && +response.EC === 1) {
            toast.success(response.EM)
            setShowAddModal(false)
            setFileUsers(null)
            await fetchListUsers()
        } else {
            console.log('run else');
            console.log('response.EC', response);
            toast.error(response.EM)
        }
    }

    const handleEditUser = async () => {
        let check = isEmptyInputEdit() && isValidValueEdit()
        let data = userDataEdit
        if (check) {
            console.log('data to edit: ', data);
            console.log('userCode old: ', dataDetail.userCode);
            let response = await updateUserInfo(data, dataDetail.userCode)
            if (response && +response.EC === 1) {
                toast.success(response.EM)
                setShowEditModal(false)
                setUserDataEdit(defaultDataToEdit)
                await fetchListUsers()
            } else {
                toast.error(response.EM)
            }
        }
    }

    const handleDeleteAUser = async (data) => {
        console.log('data to delete: ', data);
        let response = await deleteUser(data)
        if (response && +response.EC === 1) {
            toast.success(response.EM)
            setShowConfirmdelete(false)
            await fetchListUsers()
        } else {
            toast.error(response.EM)
        }
        // Close the modal after action
    };

    const handleDeleteListUsers = async () => {
        console.log('listUser to delete: ', listUsersToDelete);
        console.log('password to confirm admin to delete: ', password);
        let adminCode = admin.adminData.adminCode
        let response = await deleteListUsers({ listUsersToDelete, password, adminCode })
        if (response && +response.EC === 1) {
            console.log('list isCHecked: ', checkedItems);
            toast.success(response.EM)
            setShowDeleteModal(false);
            setListUsersToDelete([])
            setPassword("")
            await fetchListUsers()
        } else {
            toast.error(response.EM)
        }
    }

    const handlePageClick = (event) => {
        setCurrentPage(+event.selected + 1)
    }

    const handleFindUserByUserCode = async (userCode) => {
        console.log('userCode to find: ', userCode);
        let response = await fetchUserByUserCode(userCode, 1, 10)
        console.log('response.DT: ', response.DT);
        if (response && +response.EC === 1) {
            toast.info(response.EM)
            setTotalPages(response.DT.totalPage)
            setListUsers(response.DT.dataUsers)
        }
    }


    //fetch data
    const fetchListUsers = async () => {
        console.log('currenpage: ', currentPage, '. current limit: ', currentLimit);
        let response = await fetchAllEmployees(currentPage, currentLimit)
        console.log('listUser: ', response.DT.dataUsers);
        if (response && +response.EC === 1) {
            setTotalPages(response.DT.totalPage)
            setListUsers(response.DT.dataUsers)
        }


        //
        const initialCheckedItems = response.DT.dataUsers.reduce((acc, user) => {
            acc[user.userCode] = listUsersToDelete.some(u => u.userCode === user.userCode);
            return acc;
        }, {});
        setCheckedItems(initialCheckedItems);


    }

    const fetchDataUser = async (userCode) => {
        let response = await fetchUser(userCode)
        console.log('response fetchDataUser: ', response);
        if (response) {
            setDataDetail(response.DT)
        }
    }


    //action: show detail, edit, delete
    const handleShowDetailModal = async (data) => {
        console.log('data to view detail: ', data);
        await fetchDataUser(data.userCode)
        setShowDetailModal(true)
    }

    const handleShowDeleteModal = async (data) => {
        let response = await fetchDataUser(data.userCode)
        // if(response && +response.EC === 1){
        //     console.log('data to delete form: ', response.DT);
        //     setDataDetail(response.DT)
        // }
        setShowConfirmdelete(true)
    }

    const getListParkingLots = async () => {
        let response = await fetchAllParkingLot()
        if (response && +response.EC === 1) {
            console.log('list parking lots from server: ', response.DT);
            setParkingLots(response.DT)
        }
    }

    useEffect(() => {
        fetchListUsers()
        // console.log('listUser: ', listUsers);
    }, [currentPage])

    useEffect(() => {
        getListParkingLots()
    }, [])

    return (
        <div className="user-management-container">
        
            <Helmet>
                <title>Quản lý nhân viên</title>
            </Helmet>
            
            <div className="container-fluid">
                <div className="main-content">
                    
                    {/* Page Header */}
                    <div className="page-header">
                        <h1><FaUsers className="me-3" />Quản lý nhân viên</h1>
                        <p className="subtitle">Quản lý thông tin và quyền hạn của nhân viên trong hệ thống</p>
                    </div>

                    {/* Search & Filter Section */}
                    <div className="controls-section">
                        <div className="section-header mb-4">
                            <h4 className="text-primary">
                                <FaSearch className="me-2" />
                                Tìm kiếm & Lọc nhân viên
                            </h4>
                            <p className="text-muted mb-0">Tìm kiếm nhân viên theo mã hoặc thông tin cá nhân</p>
                        </div>
                        
                        <div className="search-controls">
                            <Row className="align-items-center">
                                <Col md={6}>
                                    <div className="search-input-group">
                                        <Form.Control
                                            type="text"
                                            placeholder="Nhập mã nhân viên để tìm kiếm..."
                                            className="search-input"
                                            value={userCodeToFind}
                                            onChange={(e) => setUserCodeToFind(e.target.value)}
                                        />
                                        <FaSearch className="search-icon" />
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="search-buttons d-flex justify-content-end">
                                        <Button 
                                            className="btn btn-primary me-2"
                                            onClick={() => handleFindUserByUserCode(userCodeToFind)}
                                        >
                                            <FaSearch className="me-2" />
                                            Tìm kiếm
                                        </Button>
                                        <Button 
                                            className="btn btn-danger"
                                            onClick={() => fetchListUsers()}
                                        >
                                            <FaTimes className="me-2" />
                                            Hủy bỏ
                                        </Button>
                                    </div>
                                </Col>
                            </Row>
                        </div>

                        <div className="action-buttons d-flex justify-content-between align-items-center mt-3">
                            <div className="d-flex align-items-center">
                                <OverlayTrigger
                                    placement="right"
                                    delay={{ show: 250, hide: 250 }}
                                    overlay={renderTooltip}
                                >
                                    <Button variant="outline-info" size="sm">
                                        <FaQuestionCircle className="me-2" />
                                        Thông tin khu giữ xe
                                    </Button>
                                </OverlayTrigger>
                                
                                {listUsersToDelete.length > 0 && (
                                    <div className="ms-3 text-info">
                                        <FaInfoCircle className="me-1" />
                                        Đã chọn {listUsersToDelete.length} nhân viên
                                    </div>
                                )}
                            </div>
                            
                            <div>
                                <Button 
                                    className="btn btn-success me-2"
                                    onClick={() => setShowAddModal(true)}
                                >
                                    <FaPlus className="btn-icon" />
                                    Thêm nhân viên
                                </Button>
                                <Button 
                                    className="btn btn-danger"
                                    onClick={() => setShowDeleteModal(true)}
                                    disabled={listUsersToDelete.length === 0}
                                >
                                    <FaTrash className="btn-icon" />
                                    Xóa đã chọn
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Employee Management Section */}
                    <div className="table-responsive">
                        <div className="section-header mb-4">
                            <h4 className="text-success">
                                <FaUsers className="me-2" />
                                Danh sách nhân viên
                            </h4>
                            <p className="text-muted mb-0">Quản lý và theo dõi thông tin tất cả nhân viên trong hệ thống</p>
                        </div>

                        {listUsers && listUsers.length > 0 ? (
                            <table className="modern-table table">
                                <thead>
                                    <tr>
                                        <th>
                                            <div className="custom-checkbox">
                                                <input
                                                    type="checkbox"
                                                    onChange={(e) => {
                                                        const isChecked = e.target.checked;
                                                        const newCheckedItems = {};
                                                        const newListToDelete = [];
                                                        
                                                        listUsers.forEach(user => {
                                                            newCheckedItems[user.userCode] = isChecked;
                                                            if (isChecked) {
                                                                newListToDelete.push(user);
                                                            }
                                                        });
                                                        
                                                        setCheckedItems(newCheckedItems);
                                                        setListUsersToDelete(newListToDelete);
                                                    }}
                                                />
                                            </div>
                                        </th>
                                        <th>STT</th>
                                        <th>Mã nhân viên</th>
                                        <th>Họ tên</th>
                                        <th>Giới tính</th>
                                        <th>Chức vụ</th>
                                        <th>Khu giữ xe</th>
                                        <th>Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {listUsers.map((item, index) => (
                                        <tr key={`employee-${index}`}>
                                            <td>
                                                <div className="custom-checkbox">
                                                    <input
                                                        type="checkbox"
                                                        checked={checkedItems[item.userCode] || false}
                                                        onChange={() => handleAddUserToListToDelete(item.userCode, item)}
                                                    />
                                                </div>
                                            </td>
                                            <td>{(currentPage - 1) * currentLimit + index + 1}</td>
                                            <td className="user-code">{item?.userCode}</td>
                                            <td className="user-name">{item?.userDetail?.name || 'Chưa cập nhật'}</td>
                                            <td>
                                                <span className={`gender-badge ${item?.userDetail?.gender ? 'male' : 'female'}`}>
                                                    {item?.userDetail?.gender ? 'Nam' : 'Nữ'}
                                                </span>
                                            </td>
                                            <td>
                                                <span className="role-badge">
                                                    {item?.userDetail?.role || 'Nhân viên'}
                                                </span>
                                            </td>
                                            <td className="text-center">{item?.parkingLotId}</td>
                                            <td>
                                                <div className="action-buttons">
                                                    <button
                                                        className="action-btn view-btn"
                                                        onClick={() => handleShowDetailModal(item)}
                                                        title="Xem chi tiết"
                                                    >
                                                        <FaEye />
                                                    </button>
                                                    <button
                                                        className="action-btn delete-btn"
                                                        onClick={() => handleShowDeleteModal(item)}
                                                        title="Xóa nhân viên"
                                                    >
                                                        <FaTrash />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <div className="empty-state text-center py-5">
                                <FaUsers size={60} className="text-muted mb-3" />
                                <h5 className="text-muted">Không có nhân viên nào</h5>
                                <p className="text-muted">Thêm nhân viên mới để bắt đầu quản lý</p>
                                <Button 
                                    variant="primary" 
                                    onClick={() => setShowAddModal(true)}
                                    className="mt-2"
                                >
                                    <FaPlus className="me-2" />
                                    Thêm nhân viên đầu tiên
                                </Button>
                            </div>
                        )}
                    </div>

                    {/* Pagination */}
                    {totalPages > 0 && (
                        <div className='user-footer'>
                            <ReactPaginate
                                nextLabel="Sau >"
                                onPageChange={handlePageClick}
                                pageRangeDisplayed={3}
                                marginPagesDisplayed={3}
                                pageCount={totalPages}
                                previousLabel="< Trước"
                                pageClassName="page-item"
                                pageLinkClassName="page-link"
                                previousClassName="page-item"
                                previousLinkClassName="page-link"
                                nextClassName="page-item"
                                nextLinkClassName="page-link"
                                breakLabel="..."
                                breakClassName="page-item"
                                breakLinkClassName="page-link"
                                containerClassName="pagination"
                                activeClassName="active"
                                renderOnZeroPageCount={null}
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* Modal view info */}
            <Modal
                size='xl'
                show={showDetailModal && dataDetail}
                onHide={() => setShowDetailModal(false)}
            >
                <Modal.Header closeButton>
                    <Modal.Title>
                        <FaInfoCircle className="me-2 text-primary" />
                        Thông tin chi tiết nhân viên
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Row>
                        <Col md={6}>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Mã nhân viên</Form.Label>
                                <Form.Control 
                                    type="text" 
                                    value={dataDetail.userCode || ''} 
                                    readOnly 
                                />
                            </div>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Họ tên</Form.Label>
                                <Form.Control 
                                    type="text" 
                                    value={dataDetail.name || ''} 
                                    readOnly 
                                />
                            </div>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Số điện thoại</Form.Label>
                                <Form.Control 
                                    type="text" 
                                    value={dataDetail.phoneNumber || ''} 
                                    readOnly 
                                />
                            </div>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Email</Form.Label>
                                <Form.Control 
                                    type="text" 
                                    value={dataDetail.email || ''} 
                                    readOnly 
                                />
                            </div>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Giới tính</Form.Label>
                                <Form.Control 
                                    type="text" 
                                    value={dataDetail.gender === true ? 'Nam' : 'Nữ'} 
                                    readOnly 
                                />
                            </div>
                        </Col>
                        <Col md={6}>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Ngày sinh</Form.Label>
                                <Form.Control 
                                    type="text" 
                                    value={dataDetail.dateOfBirth || ''} 
                                    readOnly 
                                />
                            </div>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Địa chỉ</Form.Label>
                                <Form.Control 
                                    type="text" 
                                    value={dataDetail.address || ''} 
                                    readOnly 
                                />
                            </div>
                            <div className="form-group mt-4">
                                <Form.Label>Thông tin bổ sung:</Form.Label>
                                <div className="d-grid gap-2 mt-2">
                                    <Button variant='outline-success' size="sm">
                                        <FaEye className="me-2" />
                                        Xem thông tin phương tiện
                                    </Button>
                                    <Button variant='outline-info' size="sm">
                                        <FaEye className="me-2" />
                                        Xem thông tin ví điện tử
                                    </Button>
                                </div>
                            </div>
                        </Col>
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDetailModal(false)}>
                        <FaTimes className="me-2" />
                        Đóng
                    </Button>
                    <Button variant="primary" onClick={() => { setShowEditModal(true); setShowDetailModal(false); }}>
                        <FaEdit className="me-2" />
                        Chỉnh sửa thông tin
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Edit user info */}
            <Modal
                size="xl"
                show={showEditModal && dataDetail}
                onHide={() => setShowEditModal(false)}
            >
                <Modal.Header closeButton>
                    <Modal.Title>
                        <FaEdit className="me-2 text-primary" />
                        Chỉnh sửa thông tin nhân viên
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Row>
                        <Col md={6}>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Mã nhân viên</Form.Label>
                                <Form.Control 
                                    type="text" 
                                    className={validInputEdit.userCode ? '' : 'is-invalid'}
                                    onChange={(e) => handleOnchangeInputEdit(e.target.value, 'userCode')} 
                                    placeholder="Nhập mã nhân viên"
                                />
                            </div>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Họ tên</Form.Label>
                                <Form.Control 
                                    type="text" 
                                    className={validInputEdit.name ? '' : 'is-invalid'}
                                    onChange={(e) => handleOnchangeInputEdit(e.target.value, 'name')} 
                                    placeholder="Nhập họ tên"
                                />
                            </div>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Số điện thoại</Form.Label>
                                <Form.Control 
                                    type="text" 
                                    className={validInputEdit.phoneNumber ? '' : 'is-invalid'}
                                    onChange={(e) => handleOnchangeInputEdit(e.target.value, 'phoneNumber')} 
                                    placeholder="Nhập số điện thoại"
                                />
                            </div>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Email</Form.Label>
                                <Form.Control 
                                    type="email" 
                                    className={validInputEdit.email ? '' : 'is-invalid'}
                                    onChange={(e) => handleOnchangeInputEdit(e.target.value, 'email')} 
                                    placeholder="Nhập email"
                                />
                            </div>
                        </Col>
                        <Col md={6}>
                            <div className="form-group">
                                <Form.Label>Giới tính</Form.Label>
                                <div className="mt-2">
                                    <Form.Check 
                                        inline
                                        type="radio"
                                        name="gender"
                                        value="Nam"
                                        label="Nam"
                                        onChange={(e) => handleOnchangeInputEdit(e.target.value, "gender")}
                                    />
                                    <Form.Check 
                                        inline
                                        type="radio"
                                        name="gender"
                                        value="Nữ"
                                        label="Nữ"
                                        onChange={(e) => handleOnchangeInputEdit(e.target.value, "gender")}
                                    />
                                    {!validInputEdit.gender && (
                                        <div className="text-danger small mt-1">Vui lòng chọn giới tính</div>
                                    )}
                                </div>
                            </div>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Ngày sinh</Form.Label>
                                <Form.Control 
                                    type="date" 
                                    className={validInputEdit.dateOfBirth ? '' : 'is-invalid'}
                                    onChange={(e) => handleOnchangeInputEdit(e.target.value, 'dateOfBirth')} 
                                />
                            </div>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Địa chỉ</Form.Label>
                                <Form.Control 
                                    type="text" 
                                    className={validInputEdit.address ? '' : 'is-invalid'}
                                    onChange={(e) => handleOnchangeInputEdit(e.target.value, 'address')} 
                                    placeholder="Nhập địa chỉ"
                                />
                            </div>
                            <div className="form-group">
                                <Form.Label><FaEye className="me-2" />Mật khẩu</Form.Label>
                                <div className="d-flex">
                                    <Form.Control 
                                        type={showPassword ? 'text' : 'password'} 
                                        className={validInputEdit.password ? '' : 'is-invalid'}
                                        onChange={(e) => handleOnchangeInputEdit(e.target.value, 'password')} 
                                        placeholder="Nhập mật khẩu mới"
                                    />
                                    <Button
                                        variant="outline-secondary"
                                        onClick={togglePasswordVisibility}
                                        className="ms-2"
                                    >
                                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                                    </Button>
                                </div>
                            </div>
                            <div className="form-group">
                                <Form.Label><FaEye className="me-2" />Nhập lại mật khẩu</Form.Label>
                                <div className="d-flex">
                                    <Form.Control 
                                        type={showRePassword ? 'text' : 'password'} 
                                        className={validInputEdit.repassword ? '' : 'is-invalid'}
                                        onChange={(e) => handleOnchangeInputEdit(e.target.value, 'repassword')} 
                                        placeholder="Nhập lại mật khẩu"
                                    />
                                    <Button
                                        variant="outline-secondary"
                                        onClick={toggleRePasswordVisibility}
                                        className="ms-2"
                                    >
                                        {showRePassword ? <FaEyeSlash /> : <FaEye />}
                                    </Button>
                                </div>
                            </div>
                        </Col>
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                        <FaTimes className="me-2" />
                        Hủy bỏ
                    </Button>
                    <Button 
                        variant="primary" 
                        onClick={() => handleEditUser()} 
                        disabled={isSaveEditDisabled}
                    >
                        <FaUsers className="me-2" />
                        Lưu thay đổi
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Add User Modal */}
            <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>
                        <FaUserPlus className="me-2 text-success" />
                        Thêm nhân viên mới
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Row>
                        <Col md={6}>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Mã nhân viên</Form.Label>
                                <Form.Control 
                                    type="text" 
                                    className={validInput.userCode ? '' : 'is-invalid'}
                                    onChange={(e) => handleOnchangeInput(e.target.value, "userCode")} 
                                    placeholder="VD: NV000001"
                                />
                            </div>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Họ tên</Form.Label>
                                <Form.Control 
                                    type="text" 
                                    className={validInput.name ? '' : 'is-invalid'}
                                    onChange={(e) => handleOnchangeInput(e.target.value, "name")} 
                                    placeholder="Nhập họ tên đầy đủ"
                                />
                            </div>
                            <div className="form-group">
                                <Form.Label>Giới tính</Form.Label>
                                <div className="mt-2">
                                    <Form.Check 
                                        inline
                                        type="radio"
                                        name="gender"
                                        value="Nam"
                                        label="Nam"
                                        onChange={(e) => handleOnchangeInput(e.target.value, "gender")}
                                    />
                                    <Form.Check 
                                        inline
                                        type="radio"
                                        name="gender"
                                        value="Nữ"
                                        label="Nữ"
                                        onChange={(e) => handleOnchangeInput(e.target.value, "gender")}
                                    />
                                    {!validInput.gender && (
                                        <div className="text-danger small mt-1">Vui lòng chọn giới tính</div>
                                    )}
                                </div>
                            </div>
                        </Col>
                        <Col md={6}>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Số điện thoại</Form.Label>
                                <Form.Control 
                                    type="text" 
                                    className={validInput.phoneNumber ? '' : 'is-invalid'}
                                    onChange={(e) => handleOnchangeInput(e.target.value, "phoneNumber")} 
                                    placeholder="VD: 0987654321"
                                />
                            </div>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Email</Form.Label>
                                <Form.Control 
                                    type="email" 
                                    className={validInput.email ? '' : 'is-invalid'}
                                    onChange={(e) => handleOnchangeInput(e.target.value, "email")} 
                                    placeholder="VD: example@gmail.com"
                                />
                            </div>
                            <div className="form-group">
                                <Form.Label><FaUsers className="me-2" />Bãi xe phụ trách</Form.Label>
                                <Form.Select 
                                    onChange={(e) => handleOnchangeInput(e.target.value, "parkingLotId")}
                                    value={userData.parkingLotId || ''}
                                >
                                    {parkingLots.length > 0 && parkingLots.map((item, index) => (
                                        <option key={`parking-${index}`} value={item.parkingLotId}>
                                            {item.description} - {item.parkingLotName}
                                        </option>
                                    ))}
                                </Form.Select>
                            </div>
                        </Col>
                    </Row>

                    <hr className="my-4" />
                    
                    <div className="bulk-upload-section">
                        <h5 className="text-center mb-3">
                            <FaFileUpload className="me-2" />
                            Thêm danh sách nhân viên (Excel)
                        </h5>
                        <Form.Group>
                            <Form.Label>Chọn file Excel (.xlsx)</Form.Label>
                            <Form.Control
                                type="file"
                                accept=".xlsx"
                                ref={fileInputRef}
                                onChange={(e) => setFileUsers(e.target.files[0])}
                            />
                            <Form.Text className="text-muted">
                                File phải có định dạng .xlsx và tuân theo template quy định
                            </Form.Text>
                        </Form.Group>
                        <Button 
                            variant="success" 
                            className="w-100 mt-3"
                            onClick={() => handleAddListUsers()}
                            disabled={!fileUsers}
                        >
                            <FaFileUpload className="me-2" />
                            Upload danh sách nhân viên
                        </Button>
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowAddModal(false)}>
                        <FaTimes className="me-2" />
                        Hủy bỏ
                    </Button>
                    <Button 
                        variant="primary" 
                        onClick={() => handleAddUser()} 
                        disabled={isSaveDisabled}
                    >
                        <FaUserPlus className="me-2" />
                        Thêm nhân viên
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Delete Employees Modal */}
            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title className="text-danger">
                        <FaTrash className="me-2" />
                        Xác nhận xóa nhân viên
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="alert alert-warning">
                        <FaInfoCircle className="me-2" />
                        Bạn có chắc chắn muốn xóa <strong>{listUsersToDelete.length}</strong> nhân viên đã chọn?
                    </div>
                    <p className="text-muted">Hành động này không thể hoàn tác và sẽ xóa vĩnh viễn thông tin nhân viên.</p>
                    <Form.Group className="mt-3">
                        <Form.Label>Nhập mật khẩu admin để xác nhận:</Form.Label>
                        <Form.Control
                            type="password"
                            value={password}
                            onChange={handlePasswordChange}
                            placeholder="Nhập mật khẩu của bạn"
                        />
                    </Form.Group>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                        <FaTimes className="me-2" />
                        Hủy bỏ
                    </Button>
                    <Button 
                        variant="danger" 
                        onClick={() => handleDeleteListUsers()}
                        disabled={!password}
                    >
                        <FaTrash className="me-2" />
                        Xóa nhân viên
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Confirm Delete Single Employee Modal */}
            <Modal show={confirmDelete} onHide={() => setShowConfirmdelete(false)}>
                <Modal.Header closeButton>
                    <Modal.Title className="text-danger">
                        <FaTrash className="me-2" />
                        Xác nhận xóa nhân viên
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="alert alert-warning">
                        <FaInfoCircle className="me-2" />
                        Bạn có chắc chắn muốn xóa nhân viên <strong>{dataDetail.userCode}</strong>?
                    </div>
                    <p className="text-muted">Hành động này không thể hoàn tác và sẽ xóa vĩnh viễn thông tin nhân viên này.</p>
                </Modal.Body>
                <Modal.Footer>
                    <Button 
                        variant="secondary" 
                        onClick={() => { setShowConfirmdelete(false); setListUsersToDelete([]) }}
                    >
                        <FaTimes className="me-2" />
                        Hủy bỏ
                    </Button>
                    <Button 
                        variant="danger" 
                        onClick={() => handleDeleteAUser(dataDetail)}
                    >
                        <FaTrash className="me-2" />
                        Xác nhận xóa
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
}

export default ListEmployees;