import React, { useContext, useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Form, Button, Row, Col, Image } from 'react-bootstrap';
import { FaEdit, FaEye, FaEyeSlash, FaTrash, FaWrench } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import './Manage.scss'
import parkingBackgroundCartoon from '../../resource/img/parkingBackground.jpg'
import _ from 'lodash';
import { addListUsers, addNewAUser, deleteListUsers, deleteUser, fetchAllUsers, fetchUser, fetchUserByUserCode, updateUserInfo, fetchAvatarUser } from '../../services/adminService'
import ReactPaginate from 'react-paginate';
import { toast } from 'react-toastify';

import { AdminContext } from '../../context/AdminContext';
import faceImageDefault from '../../resource/img/MS.png'
import { convertMongoDateToInputDate } from '../../utils/utils';
import { useNavigate } from 'react-router-dom/dist';
import { useDispatch, useSelector } from 'react-redux';




const ListClients = (props) => {


    const admin = useSelector(state => state.admin)
    const dispatch = useDispatch()

    let validInputDefault = {
        userCode: true,
        name: true,
        gender: true,
        phoneNumber: true,
        email: true,
        faceImage: true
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
        faceImage: true,
    }

    let defaultDataToAdd = {
        userCode: '',
        name: '',
        gender: '',
        phoneNumber: '',
        email: '',
        accountPassword: '123123123',
        faceImage: null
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
        faceImage: null,
    }

    let navigate = useNavigate()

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
    const [faceImageAdd, setFaceIamgeAdd] = useState("")
    const [faceImageView, setFaceImageView] = useState("")

    //state edit
    const [dataBeforeEdit, setDataBeforeEdit] = useState({})
    const [dataDetail, setDataDetail] = useState({})
    const [userDataEdit, setUserDataEdit] = useState(defaultDataToEdit)
    const [validInputEdit, setValidInputEdit] = useState(validInputEditDefault)
    const [isSaveEditDisabled, setIsSaveEditDisabled] = useState(true)
    const [showPassword, setShowPassword] = useState(false)
    const [showRePassword, setShowRePassword] = useState(false)
    const [faceImageEditShow, setFaceImageEditShow] = useState("../../resource/img/MS.png")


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
        if (name === 'faceImage') {
            const reader = new FileReader()
            reader.onloadend = () => {
                setFaceIamgeAdd(reader.result)
            }
            reader.readAsDataURL(value)
        }
        let _userData = _.cloneDeep(userData)
        _userData[name] = value
        setUserData(_userData)


        if (_userData.userCode === '' && _userData.name === '' && _userData.gender === '' && _userData.phoneNumber === '' && _userData.email === '' && _userData.faceImage === '')
            setIsSaveDisabled(true)
        else
            setIsSaveDisabled(false)
    }

    const handleOnchangeInputEdit = (value, name) => {
        console.log('name: ', name);
        if (name === 'faceImage') {
            const reader = new FileReader()
            console.log('runed');
            reader.onloadend = () => {
                console.log('faceAvt url:', reader.result);
                setFaceImageEditShow(reader.result)
            }
            reader.readAsDataURL(value)
        }
        let _userDataEdit = _.cloneDeep(userDataEdit)
        _userDataEdit[name] = value
        setUserDataEdit(_userDataEdit)
        console.log('editData: ', _userDataEdit);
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

    let isAldult = (birthDateString) => {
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


    let isValidValueEdit = () => {
        const regexCode = /^\d{8}$/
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
        let field = ['userCode', 'name', 'gender', 'phoneNumber', 'email', 'faceImage']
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

    let isValidValue = () => {
        const regexCode = /^\d{8}$/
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
            const formData = new FormData()
            formData.append('userCode', userData.userCode)
            formData.append('name', userData.name)
            formData.append('gender', userData.gender)
            formData.append('phoneNumber', userData.phoneNumber)
            formData.append('email', userData.email)
            formData.append('accountPassword', userData.accountPassword)
            formData.append('faceImage', userData.faceImage)
            console.log('formData: \n');
            for (let [key, value] of formData.entries()) {
                console.log(key, " : ", value);
            }
            let response = await addNewAUser(formData)
            if (response && +response.EC === 1) {
                toast.success(response.EM)
                setShowAddModal(false)
                setUserData(defaultDataToAdd)
                setFaceIamgeAdd("")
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
        let response = await addListUsers(formData)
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
        let response = await fetchAllUsers(currentPage, currentLimit)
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
        if (response) {
            setDataDetail(response.DT)
            return response.DT
        }
    }

    const fetchImageUser = async (faceAvatarFileName) => {
        let response = await fetchAvatarUser(faceAvatarFileName)
        console.log('response at fetchImageUser: ', response);
    }


    //action: show detail, edit, delete
    const handleShowDetailModal = async (data) => {
        let dataDetailModal = await fetchDataUser(data.userCode)
        console.log('data in detail modal: ', dataDetailModal, ' image in detail: ', dataDetailModal.faceImage.imageUrl);
        setShowDetailModal(true)
        let imageUser = await fetchImageUser(dataDetailModal.faceImage.fileName)
        setFaceImageView(imageUser)
    }

    const handleShowDeleteModal = async (data) => {
        await fetchDataUser(data.userCode)
        setShowConfirmdelete(true)
    }

    useEffect(() => {
        fetchListUsers()
        console.log('admin info: ', admin);
        // console.log('listUser: ', listUsers);
    }, [currentPage])


    // useEffect(() => {
    //     // Reset checked items when listUsers is updated
    //     setCheckedItems({});
    //   }, [listUsers]);


    return (
        <>
            <Helmet>
                <title>Quản lý người dùng</title>
            </Helmet>
            <main style={{ backgroundImage: `url(${parkingBackgroundCartoon})` }}>
                <div className="container my-5">
                    <Form
                        style={{
                            borderStyle: 'solid',
                            backgroundColor: 'rgba(255, 255, 255, 0.7)', // Set a semi-transparent white background
                            backdropFilter: 'blur(10px)', // Apply a blur effect
                            margin: 'auto',
                            padding: '2.5%',
                        }}
                    >
                        <h3 className="mb-4">Quản lý người dùng</h3>
                        <section>
                            <div className="container-xl">
                                <div className="table-responsive">
                                    <div className="table-wrapper" style={{ minHeight: '50%' }}>
                                        <div className="table-title">
                                            <div className="row">
                                                <div className="col-sm-4 col-4">
                                                    <h2>Danh sách <b>người dùng</b></h2>
                                                </div>
                                                <div className="col-sm-8 col-8">
                                                    <div style={{ float: 'right', padding: '0% 2%' }}>
                                                        <div className="form-group d-flex justify-content-evenly">
                                                            <input
                                                                type="text"
                                                                name="findUserById"
                                                                id="findUserById"
                                                                placeholder="Nhập mã người dùng"
                                                                style={{ padding: '2%' }}
                                                                onChange={(event) => setUserCodeToFind(event.target.value)}
                                                            />
                                                            <Button className="btn btn-primary" type="button" style={{ marginLeft: '0', padding: '2%' }} onClick={() => { handleFindUserByUserCode(userCodeToFind) }}>
                                                                Tìm
                                                            </Button>
                                                            <Button className="btn btn-danger" type="button" style={{ marginLeft: '0', padding: '2%' }} onClick={() => { fetchListUsers() }}>
                                                                Hủy
                                                            </Button>
                                                        </div>
                                                    </div>
                                                    <Button className="btn btn-success" id="btnThemPhieu" onClick={() => setShowAddModal(true)}>
                                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" className="bi bi-plus-square-fill" viewBox="0 0 16 16">
                                                            <path d="M2 0a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2zm6.5 4.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3a.5.5 0 0 1 1 0" />
                                                        </svg>
                                                        <span style={{ marginRight: '10px' }}>Thêm người dùng</span>
                                                    </Button>
                                                    <Button className="btn btn-danger" id="btnXoaNguiDung" onClick={() => setShowDeleteModal(true)}>
                                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" className="bi bi-x-circle" viewBox="0 0 16 16">
                                                            <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16" />
                                                            <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708" />
                                                        </svg>
                                                        <span style={{ marginRight: '10px' }}>Xóa</span>
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                        <table className="table table-striped table-hover">
                                            <thead>
                                                <tr>
                                                    <th></th>
                                                    <th>STT</th>
                                                    <th>Mã người dùng</th>
                                                    <th>Họ tên</th>
                                                    <th>Giới tính</th>
                                                    <th>Chức vụ</th>
                                                    <th>Tùy chọn</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {/* Table rows would go here */}
                                                {
                                                    listUsers && listUsers.length > 0 ?
                                                        <>
                                                            {
                                                                listUsers.map((item, index) => {
                                                                    return (
                                                                        <tr key={`item ${index}`}>
                                                                            <td>
                                                                                <span className="custom-checkbox">
                                                                                    <input
                                                                                        type="checkbox"
                                                                                        id={`checkbox-${item.userCode}`}
                                                                                        name="options[]"
                                                                                        // isChecked = {false}
                                                                                        // checked={checkedItems[item.userCode] || false}
                                                                                        // //onClick={()=>handleAddUserToListToDelete(item.userCode, item)}
                                                                                        // onClick={() => handleCheckboxChange(item.userCode, item)}
                                                                                        checked={checkedItems[item.userCode]}
                                                                                        onChange={() => handleAddUserToListToDelete(item.userCode, item)}
                                                                                    />
                                                                                    <Form.Label htmlFor="checkbox"></Form.Label>
                                                                                </span>
                                                                            </td>
                                                                            <td>{index + 1}</td>
                                                                            <td>{item?.userCode}</td>
                                                                            <td>{item?.userDetail?.name ? item.userDetail.name : 'Không có tên'}</td>
                                                                            <td>{item?.userDetail?.gender === true ? 'Nam' : 'Nữ'}</td>
                                                                            <td>{item?.userDetail?.role}</td>
                                                                            <td className='d-flex'>
                                                                                <a className="delete hoverable" onClick={() => handleShowDetailModal(item)}>
                                                                                    <i
                                                                                        className="material-icons hoverable"
                                                                                        style={{ color: 'red' }}
                                                                                        data-toggle="tooltip"
                                                                                        title="Xem chi tiết"
                                                                                    >
                                                                                        <FaEye size={16} color="green" />
                                                                                    </i>
                                                                                </a>

                                                                                <a className="delete hoverable" onClick={() => handleShowDeleteModal(item)}>
                                                                                    <i
                                                                                        className="material-icons hoverable"
                                                                                        style={{ color: 'red' }}
                                                                                        data-toggle="tooltip"
                                                                                        title="Xóa"
                                                                                    >
                                                                                        <FaTrash size={16} color="red" />
                                                                                    </i>
                                                                                </a>

                                                                            </td>
                                                                        </tr>
                                                                    )
                                                                })
                                                            }
                                                        </>
                                                        :
                                                        <>
                                                            <tr>
                                                                <td colSpan={6}>Danh sách trống</td>
                                                            </tr>
                                                        </>
                                                }
                                            </tbody>
                                        </table>

                                        {/* <div className="d-flex justify-content-between w-100">
                                            <div className="hint-text">Hiển thị <b>5</b> của <b>25</b> người dùng</div>
                                            <ul className="pagination">
                                                <li className="page-item ">
                                                    <a href="#" className="page-link">Trang trước</a>
                                                </li>
                                                <li className="page-item active">
                                                    <a href="#" className="page-link">1</a>
                                                </li>
                                                <li className="page-item">
                                                    <a href="#" className="page-link">Trang sau</a>
                                                </li>
                                            </ul>
                                        </div> */}
                                    </div>
                                </div>
                                {totalPages > 0 &&
                                    <div className='user-footer' style={{ color: 'black' }}>
                                        <ReactPaginate
                                            nextLabel="next >"
                                            onPageChange={handlePageClick}
                                            pageRangeDisplayed={3}
                                            marginPagesDisplayed={3}
                                            pageCount={totalPages}
                                            previousLabel="< previous"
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
                                }
                            </div>
                        </section>
                    </Form>
                </div>
            </main>
            {/* Modal view info */}
            <Modal
                size='xl'
                show={showDetailModal && dataDetail}
                onHide={() => setShowDetailModal(false)}
            // aria-labelledby="example-modal-sizes-title-lg"
            >
                <Modal.Header closeButton>
                    <Modal.Title id="example-modal-sizes-title-lg">
                        Thông tin chi tiết
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className='row'>
                        <div className='col-6'>
                            <div className="form-group">
                                <Form.Label>Mã người dùng</Form.Label>
                                <input type="text" className={'form-control'} defaultValue={dataDetail.userCode} />
                            </div>
                            <div className="form-group">
                                <Form.Label>Họ tên</Form.Label>
                                <input type="text" className={'form-control'} defaultValue={dataDetail.name} />
                            </div>
                            <div className="form-group">
                                <Form.Label>Số điện thoại</Form.Label>
                                <input type="text" className={'form-control'} defaultValue={dataDetail.phoneNumber} />
                            </div>
                            <div className="form-group">
                                <Form.Label>Email</Form.Label>
                                <input type="text" className={'form-control'} defaultValue={dataDetail.email} />
                            </div>
                            <div className="form-group">
                                <Form.Label>Giới tính</Form.Label>
                                <input type="text" className={'form-control'} defaultValue={dataDetail.gender === true ? 'Nam' : 'Nữ'} />
                            </div>
                            <br /><br />
                            <div className="form-group">
                                <Form.Label>Xem thêm: </Form.Label>
                                <Button style={{ marginLeft: '20%' }} variant='success'>Thông tin phương tiện</Button>
                                {/* <input type="text" className={validInput.userCode === true ? 'form-control' : 'form-control is-invalid'} required onChange={(event)=> handleOnchangeInput(event.target.value, "userCode")}/> */}
                            </div>
                            <br /><br />
                            <div className="form-group">
                                <Form.Label>Xem thêm: </Form.Label>
                                {/* <input type="text" className={validInput.userCode === true ? 'form-control' : 'form-control is-invalid'} required onChange={(event)=> handleOnchangeInput(event.target.value, "userCode")}/> */}
                                <Button style={{ marginLeft: '20%' }} variant='success'>Thông tin ví điện tử</Button>
                            </div>
                        </div>
                        <div className='col-6'>
                            <div className="form-group">
                                <Form.Label>Ngày sinh</Form.Label>
                                <input type="text" className={'form-control'} defaultValue={dataDetail.dateOfBirth} />
                            </div>
                            <div className="form-group">
                                <Form.Label>Địa chỉ</Form.Label>
                                <input type="text" className={'form-control'} defaultValue={dataDetail.address} />
                            </div>
                            <div className='form-group'>
                                <Form.Label>Ảnh đại diện</Form.Label>
                                <Col sm={9}>
                                    <div style={{
                                        width: '50%',
                                        height: '240px',
                                        border: 'solid',
                                        overflow: 'hidden',
                                        position: 'relative',
                                        color: "black",
                                    }}>
                                        <Image src={dataDetail.faceImage?.imageUrl} style={{ width: '100%', height: 'auto' }} alt="image" />
                                    </div>
                                </Col>
                            </div>
                        </div>
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDetailModal(false)}>
                        Hủy
                    </Button>
                    <Button variant="primary" onClick={() => { setShowEditModal(true); setShowDetailModal(false); setDataBeforeEdit(dataDetail) }}>
                        Sửa thông tin
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Edit user info */}
            <Modal
                size="xl"
                show={showEditModal && dataDetail}
                onHide={() => { setShowEditModal(false); setDataBeforeEdit({}) }}
                aria-labelledby="example-modal-sizes-title-lg"
            >
                <Modal.Header closeButton>
                    <Modal.Title id="example-modal-sizes-title-lg">
                        Chỉnh sửa thông tin
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className='row'>
                        <div className='col-6'>
                            <div className="form-group">
                                <Form.Label>Mã người dùng</Form.Label>
                                <input type="text" defaultValue={dataBeforeEdit.userCode} className={validInputEdit.userCode === true ? 'form-control' : 'form-control is-invalid'} onChange={(event) => handleOnchangeInputEdit(event.target.value, 'userCode')} />
                            </div>
                            <div className="form-group">
                                <Form.Label>Họ tên</Form.Label>
                                <input type="text" defaultValue={dataBeforeEdit.name} className={validInputEdit.name === true ? 'form-control' : 'form-control is-invalid'} onChange={(event) => handleOnchangeInputEdit(event.target.value, 'name')} />
                            </div>
                            <div className="form-group">
                                <Form.Label>Số điện thoại</Form.Label>
                                <input type="text" defaultValue={dataBeforeEdit.phoneNumber} className={validInputEdit.phoneNumber === true ? 'form-control' : 'form-control is-invalid'} onChange={(event) => handleOnchangeInputEdit(event.target.value, 'phoneNumber')} />
                            </div>
                            <div className="form-group">
                                <Form.Label>Email</Form.Label>
                                <input type="email" defaultValue={dataBeforeEdit.email} className={validInputEdit.email === true ? 'form-control' : 'form-control is-invalid'} onChange={(event) => handleOnchangeInputEdit(event.target.value, 'email')} />
                            </div>
                        </div>
                        <div className='col-6'>
                            <div className="form-group">
                                <Form.Label style={{ marginRight: '15%' }}>Giới tính</Form.Label><br />
                                <Form.Check // prettier-ignore
                                    inline
                                    type={'radio'}
                                    // id={`default-${type}`}
                                    name='gender'
                                    value={'Nam'}
                                    label={'Nam'}
                                    checked={dataBeforeEdit.gender === true}
                                    onClick={(event) => handleOnchangeInputEdit(event.target.value, "gender")}
                                />
                                <Form.Check // prettier-ignore
                                    inline
                                    type={'radio'}
                                    // id={`default-${type}`}
                                    name='gender'
                                    value={'Nữ'}
                                    label={'Nữ'}
                                    checked={dataBeforeEdit.gender === false}
                                    onClick={(event) => handleOnchangeInputEdit(event.target.value, "gender")}
                                />
                                <br />
                                {validInputEdit.gender === true ? <></> : <span className='err' style={{ color: 'red', fontStyle: 'italic' }}>Hãy chọn giới tính.</span>}
                                <br />
                            </div>
                            <div className="form-group">
                                <Form.Label>Ngày sinh: </Form.Label>
                                <input type="date" defaultValue={convertMongoDateToInputDate(new Date(dataBeforeEdit.dateOfBirth))} className={validInputEdit.dateOfBirth === true ? 'form-control' : 'form-control is-invalid'} onChange={(event) => handleOnchangeInputEdit(event.target.value, 'dateOfBirth')} />
                            </div>
                            <div className="form-group">
                                <Form.Label>Địa chỉ: </Form.Label>
                                <input type="text" defaultValue={dataBeforeEdit.address} className={validInputEdit.address === true ? 'form-control' : 'form-control is-invalid'} onChange={(event) => handleOnchangeInputEdit(event.target.value, 'address')} />
                            </div>
                            <div className="form-group">
                                <Form.Label>Mật khẩu: </Form.Label>
                                <div className='d-flex'>
                                    <input type={showPassword ? 'text' : 'password'} className={validInputEdit.password === true ? 'form-control' : 'form-control is-invalid'} onChange={(event) => handleOnchangeInputEdit(event.target.value, 'password')} />
                                    <Button
                                        className="password-toggle-btn"
                                        onClick={togglePasswordVisibility}
                                        style={{ marginLeft: '8px', boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)', borderStyle: "solid" }}
                                    >
                                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                                    </Button>
                                </div>
                            </div>
                            <div className="form-group">
                                <Form.Label>Nhập lại mật khẩu: </Form.Label>
                                <div className='d-flex'>
                                    <input type={showRePassword ? 'text' : 'password'} className={validInputEdit.repassword === true ? 'form-control' : 'form-control is-invalid'} onChange={(event) => handleOnchangeInputEdit(event.target.value, 'repassword')} />
                                    <Button
                                        className="password-toggle-btn"
                                        onClick={toggleRePasswordVisibility}
                                        style={{ marginLeft: '8px', boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)', borderStyle: "solid" }}
                                    >
                                        {showRePassword ? <FaEyeSlash /> : <FaEye />}
                                    </Button>
                                </div>
                            </div>
                            <div className='form-group'>
                                <Form.Label>Ảnh đại diện</Form.Label>
                                <Col sm={9}>
                                    <div style={{
                                        width: '50%',
                                        height: '240px',
                                        border: 'solid',
                                        overflow: 'hidden',
                                        position: 'relative',
                                        color: "black",
                                    }}>
                                        <Image src={dataBeforeEdit?.faceImage || faceImageEditShow} style={{ width: '100%', height: 'auto' }} alt="image" />
                                    </div>
                                </Col>
                                <input type='file' defaultValue={dataBeforeEdit?.faceImage} onChange={(event) => handleOnchangeInputEdit(event.target.files[0], 'faceImage')}></input>
                            </div>
                        </div>
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                        Hủy
                    </Button>
                    <Button variant="primary" onClick={() => handleEditUser()} disabled={isSaveEditDisabled}>
                        Lưu
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Add User Modal */}
            <Modal show={showAddModal} onHide={() => { setShowAddModal(false); setFaceIamgeAdd("") }}>
                <Modal.Header closeButton>
                    <Modal.Title>Thêm người dùng</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {/* Add user form goes here */}
                    {/* <form action=""> */}
                    <div className="form-group">
                        <Form.Label>Mã người dùng</Form.Label>
                        <input type="text" className={validInput.userCode === true ? 'form-control' : 'form-control is-invalid'} required onChange={(event) => handleOnchangeInput(event.target.value, "userCode")} />
                    </div>
                    <div className="form-group">
                        <Form.Label>Họ tên</Form.Label>
                        <input type="email" className={validInput.name === true ? 'form-control' : 'form-control is-invalid'} required onChange={(event) => handleOnchangeInput(event.target.value, "name")} />
                    </div>
                    <br />
                    <div className="form-group">
                        <Form.Label style={{ marginRight: '15%' }}>Giới tính</Form.Label>
                        <Form.Check // prettier-ignore
                            inline
                            type={'radio'}
                            // id={`default-${type}`}
                            name='gender'
                            value={'Nam'}
                            label={'Nam'}
                            onClick={(event) => handleOnchangeInput(event.target.value, "gender")}
                        />
                        <Form.Check // prettier-ignore
                            inline
                            type={'radio'}
                            // id={`default-${type}`}
                            name='gender'
                            value={'Nữ'}
                            label={'Nữ'}
                            onClick={(event) => handleOnchangeInput(event.target.value, "gender")}
                        />
                        <br />
                        {validInput.gender === true ? <></> : <span className='err' style={{ color: 'red', fontStyle: 'italic' }}>Hãy chọn giới tính.</span>}
                        <br />
                    </div>
                    <div className="form-group">
                        <Form.Label>Số điện thoại</Form.Label>
                        <input type="text" className={validInput.phoneNumber === true ? 'form-control' : 'form-control is-invalid'} required onChange={(event) => handleOnchangeInput(event.target.value, "phoneNumber")} />
                    </div>
                    <div className="form-group">
                        <Form.Label>Email</Form.Label>
                        <input type="email" className={validInput.email === true ? 'form-control' : 'form-control is-invalid'} required onChange={(event) => handleOnchangeInput(event.target.value, "email")} />
                    </div>
                    <div className='form-group'>
                        <Form.Label>Ảnh đại diện</Form.Label>
                        <Col sm={9}>
                            <div style={{
                                width: '50%',
                                height: '240px',
                                border: 'solid',
                                overflow: 'hidden',
                                position: 'relative',
                                color: "black",
                            }}>
                                <Image src={faceImageAdd || faceImageDefault} style={{ width: '100%', height: 'auto' }} alt="image" />
                            </div>
                        </Col>
                        <input type='file' defaultValue={dataBeforeEdit?.faceImage} required onChange={(event) => handleOnchangeInput(event.target.files[0], 'faceImage')}></input>
                    </div>
                    {/* </form> */}
                    <br /><hr /><br />
                    {/* <form action=""> */}
                    <div className="form-group">
                        <Form.Label htmlFor="">
                            <p className="h5">Thêm danh sách người dùng</p>
                        </Form.Label><br /><br />
                        <input
                            type="file"
                            accept=".xlsx"
                            name="fileUser"
                            id="txtFile"
                            ref={fileInputRef}
                            onChange={(event) => { setFileUsers(event.target.files[0]) }}
                        />
                        <span id="errFile" className="err">(*)</span><br /><br />
                    </div>
                    <button type="submit" className="btn btn-success w-100" data-bs-dismiss="modal" onClick={() => { handleAddListUsers() }}
                    >Thêm
                    </button>
                    {/* </form> */}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => { setShowAddModal(false); setFaceIamgeAdd("") }}>
                        Hủy
                    </Button>
                    <Button variant="primary" onClick={() => handleAddUser()} disabled={isSaveDisabled}>
                        Thêm người dùng
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Modal xóa nhiều */}
            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Xác nhận xóa?</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p>Bạn có chắc là muốn xóa những người dùng trên?</p>
                    <p className="text-warning"><small>Hành động này không thể hoàn tác.</small></p>
                    <p>Hãy nhập mật khẩu để xác minh bạn là quản trị viên</p>
                    <Form.Control
                        type="password"
                        value={password}
                        onChange={handlePasswordChange}
                        placeholder="Nhập mật khẩu"
                    />
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" className='btn' onClick={() => setShowDeleteModal(false)}>
                        Hủy
                    </Button>
                    <Button variant="danger" className='btn' type="submit" onClick={() => handleDeleteListUsers()}>
                        Xóa
                    </Button>
                </Modal.Footer>
            </Modal>

            {/*    Modal xác nhận xóa*/}
            <Modal show={confirmDelete} onHide={() => setShowConfirmdelete(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Xác nhận xóa?</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p>Bạn có chắc chắn muốn xóa người dùng có mã {dataDetail.userCode}?</p>
                    <p className="text-warning"><small>Hành động này không thể hoàn tác.</small></p>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => { setShowConfirmdelete(false); setListUsersToDelete([]) }}>
                        Hủy
                    </Button>
                    <Button variant="danger" onClick={() => handleDeleteAUser(dataDetail)}>
                        Xóa
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
}

export default ListClients;