import React, { useContext, useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Form, Button, Row, Col, Image, Modal, Nav, Badge } from 'react-bootstrap';
import { FaEdit, FaEye, FaEyeSlash, FaTrash, FaWrench } from 'react-icons/fa';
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
    const [activeDetailTab, setActiveDetailTab] = useState('profile')
    const [previewModalImage, setPreviewModalImage] = useState(null)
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
        setValidInputEdit(validInputEditDefault);
        let field = ['userCode', 'name', 'phoneNumber', 'email', 'gender'];
        let check = true;
        for (let i = 0; i < field.length; i++) {
            if (!userDataEdit[field[i]]) {
                let _validInputEdit = _.cloneDeep(validInputEditDefault);
                _validInputEdit[field[i]] = false;
                setValidInputEdit(_validInputEdit);
                toast.error(`Vui lòng nhập: ${field[i]}`);
                check = false;
                break;
            }
        }
        return check;
    };

    let isAldult = (birthDateString) => {
        if (!birthDateString) return true;
        const birthDate = new Date(birthDateString);
        if (isNaN(birthDate.getTime())) return true;
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }
        return age >= 18;
    };

    let isValidValueEdit = () => {
        const regexPhone = /^0\d{9,10}$/;
        const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const regexPwd = /^[\s\S]{6,20}$/;

        if (!userDataEdit['userCode']?.trim()) {
            toast.error('Mã người dùng không hợp lệ.');
            setValidInputEdit({ ...validInputEditDefault, userCode: false });
            return false;
        } else {
            setValidInputEdit(prev => ({ ...prev, userCode: true }));
        }

        if (userDataEdit['phoneNumber'] && !regexPhone.test(userDataEdit['phoneNumber'])) {
            toast.error('Số điện thoại không hợp lệ (10 chữ số).');
            setValidInputEdit({ ...validInputEditDefault, phoneNumber: false });
            return false;
        } else {
            setValidInputEdit(prev => ({ ...prev, phoneNumber: true }));
        }

        if (userDataEdit['email'] && !regexEmail.test(userDataEdit['email'])) {
            toast.error('Email không hợp lệ.');
            setValidInputEdit({ ...validInputEditDefault, email: false });
            return false;
        } else {
            setValidInputEdit(prev => ({ ...prev, email: true }));
        }

        if (!userDataEdit['gender']) {
            toast.error('Vui lòng chọn giới tính.');
            setValidInputEdit({ ...validInputEditDefault, gender: false });
            return false;
        } else {
            setValidInputEdit(prev => ({ ...prev, gender: true }));
        }

        if (userDataEdit['dateOfBirth'] && !isAldult(userDataEdit['dateOfBirth'])) {
            toast.error('Người dùng phải từ đủ 18 tuổi.');
            setValidInputEdit({ ...validInputEditDefault, dateOfBirth: false });
            return false;
        } else {
            setValidInputEdit(prev => ({ ...prev, dateOfBirth: true }));
        }

        if (userDataEdit['password']) {
            if (!regexPwd.test(userDataEdit['password'])) {
                toast.error('Mật khẩu mới phải từ 6 đến 20 ký tự.');
                setValidInputEdit({ ...validInputEditDefault, password: false });
                return false;
            }
            if (userDataEdit['password'] !== userDataEdit['repassword']) {
                toast.error('Mật khẩu xác nhận không khớp.');
                setValidInputEdit({ ...validInputEditDefault, repassword: false });
                return false;
            }
        }

        return true;
    };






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
        // const regexCode = /^\d{8}$/
        // const regexFullName = 
        const regexPhone = /^0\d{9}$/
        const regexEmail = /^[a-zA-Z0-9!#$%&'*+/=?^_`{|}~.-]{5,16}@gmail\.com$/;

        // if (regexCode.test(userData['userCode']) === false) {
        //     toast.error('Mã không hợp lệ.')
        //     setValidInput({ ...validInputDefault, userCode: false })
        //     return false;
        //     // }else if(userData['userCode'] === ''){
        //     //     toast.error('Không được bỏ trống.')
        //     //     setValidInput({...validInputDefault, userCode: false})
        //     //     return false;
        // } else {
        //     setValidInput({ ...validInputDefault, userCode: true })
        // }

        setValidInput({ ...validInputDefault, userCode: true })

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
            if (response && response.ok) {
                toast.success(response.message)
                setShowAddModal(false)
                setUserData(defaultDataToAdd)
                setFaceIamgeAdd("")
                await fetchListUsers()
            } else {
                toast.error(response.message)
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
        if (response && response.ok) {
            toast.success(response.message)
            setShowAddModal(false)
            setFileUsers(null)
            await fetchListUsers()
        } else {
            console.log('run else');
            console.log('response.ok', response);
            toast.error(response.message)
        }
    }

    const handleEditUser = async () => {
        let check = isEmptyInputEdit() && isValidValueEdit()
        let data = userDataEdit
        if (check) {
            console.log('data to edit: ', data);
            console.log('userCode old: ', dataDetail.userCode);
            let response = await updateUserInfo(data, dataDetail.userCode)
            if (response && response.ok) {
                toast.success(response.message)
                setShowEditModal(false)
                setUserDataEdit(defaultDataToEdit)
                await fetchListUsers()
            } else {
                toast.error(response.message)
            }
        }
    }

    const handleDeleteAUser = async (data) => {
        console.log('data to delete: ', data);
        let response = await deleteUser(data)
        if (response && response.ok) {
            toast.success(response.message)
            setShowConfirmdelete(false)
            await fetchListUsers()
        } else {
            toast.error(response.message)
        }
        // Close the modal after action
    };

    const handleDeleteListUsers = async () => {
        console.log('listUser to delete: ', listUsersToDelete);
        console.log('password to confirm admin to delete: ', password);
        let adminCode = admin.adminData.adminCode
        let response = await deleteListUsers({ listUsersToDelete, password, adminCode })
        if (response && response.ok) {
            console.log('list isCHecked: ', checkedItems);
            toast.success(response.message)
            setShowDeleteModal(false);
            setListUsersToDelete([])
            setPassword("")
            await fetchListUsers()
        } else {
            toast.error(response.message)
        }
    }

    const handlePageClick = (event) => {
        setCurrentPage(+event.selected + 1)
    }

    const handleFindUserByUserCode = async (userCode) => {
        console.log('userCode to find: ', userCode);
        let response = await fetchUserByUserCode(userCode, 1, 10)
        console.log('response.data: ', response.data);
        if (response && response.ok) {
            toast.info(response.message)
            setTotalPages(response.data.totalPage)
            setListUsers(response.data.dataUsers)
        }
    }

    //fetch data
    const fetchListUsers = async () => {
        console.log('currenpage: ', currentPage, '. current limit: ', currentLimit);
        let response = await fetchAllUsers(currentPage, currentLimit)
        console.log('listUser: ', response.data.dataUsers);
        if (response && response.ok) {
            setTotalPages(response.data.totalPage)
            setListUsers(response.data.dataUsers)
        }


        //
        const initialCheckedItems = response.data.dataUsers.reduce((acc, user) => {
            acc[user.userCode] = listUsersToDelete.some(u => u.userCode === user.userCode);
            return acc;
        }, {});
        setCheckedItems(initialCheckedItems);


    }

    const fetchDataUser = async (userCode) => {
        let response = await fetchUser(userCode)
        if (response) {
            setDataDetail(response.data)
            return response.data
        }
    }

    const fetchImageUser = async (faceAvatarFileName) => {
        let response = await fetchAvatarUser(faceAvatarFileName)
        return response?.data?.DT || null
    }


    //action: show detail, edit, delete
    const handleShowDetailModal = async (data) => {
        let dataDetailModal = await fetchDataUser(data.userCode)
        setActiveDetailTab('profile')
        setShowDetailModal(true)
        const imagePublicId = dataDetailModal?.faceImage?.fileName
        const imageUrl = dataDetailModal?.faceImage?.imageUrl
            || (imagePublicId ? await fetchImageUser(imagePublicId) : null)
        setFaceImageView(imageUrl || null)
    }

    const handleShowDeleteModal = async (data) => {
        await fetchDataUser(data.userCode)
        setShowConfirmdelete(true)
    }

    const handleShowEditDirect = async (item) => {
        let dataDetailModal = await fetchDataUser(item.userCode)
        const target = dataDetailModal || item || {}
        let bDateStr = ''
        if (target.dateOfBirth) {
            try {
                bDateStr = convertMongoDateToInputDate(new Date(target.dateOfBirth))
            } catch {
                bDateStr = ''
            }
        }
        const isHex = typeof target.userCode === 'string' && /^[0-9A-Fa-f]{8}$/.test(target.userCode) && /[A-Fa-f]/.test(target.userCode);
        const uCode = (target.legacyUserAccountCode && isHex) ? target.legacyUserAccountCode : (target.userCode || '');
        const rawRfid = target.rfidCard || (isHex ? target.userCode : '');
        const rfid = (rawRfid && !String(rawRfid).toLowerCase().includes('chưa')) ? rawRfid : '';

        const initialData = {
            userCode: uCode || '',
            rfidCard: rfid || '',
            name: target.name || target.fullName || target.userDetail?.name || '',
            phoneNumber: target.phoneNumber || target.userDetail?.phoneNumber || '',
            email: target.email || target.userDetail?.email || '',
            gender: (target.gender === true || target.userDetail?.gender === true || target.gender === 'Nam') ? 'Nam' : 'Nữ',
            dateOfBirth: bDateStr,
            address: target.address || target.userDetail?.address || '',
            password: '',
            repassword: '',
            faceImage: target.faceImage || null,
        }
        setDataBeforeEdit(target)
        setUserDataEdit(initialData)
        setIsSaveEditDisabled(false)
        setShowEditModal(true)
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
        <div className="user-management-container">
            <Helmet>
                <title>Quản lý người dùng - Hệ thống bãi giữ xe</title>
            </Helmet>

            <div className="container">
                <div className="main-content">
                    {/* Page Header */}
                    <div className="page-header">
                        <h3 className="d-flex align-items-center gap-2">
                            <i className="bi bi-people-fill text-primary"></i>
                            Quản lý người dùng
                        </h3>
                        <p className="subtitle">Quản lý thông tin và quyền truy cập của người dùng hệ thống</p>
                    </div>

                    {/* Controls Section */}
                    <div className="controls-section">
                        {/* Search Controls */}
                        <div className="search-controls">
                            <div className="row align-items-center g-2">
                                <div className="col-md-8">
                                    <div className="search-input-group">
                                        <input
                                            type="text"
                                            className="form-control search-input"
                                            placeholder="Nhập mã người dùng để tìm kiếm..."
                                            value={userCodeToFind}
                                            onChange={(event) => setUserCodeToFind(event.target.value)}
                                        />
                                        <i className="bi bi-search search-icon"></i>
                                    </div>
                                </div>
                                <div className="col-md-4">
                                    <div className="search-buttons d-flex gap-2">
                                        <Button
                                            variant="primary"
                                            className="rounded-3 px-3 py-2 fw-medium d-flex align-items-center gap-2"
                                            onClick={() => handleFindUserByUserCode(userCodeToFind)}
                                        >
                                            <i className="bi bi-search"></i>
                                            <span>Tìm kiếm</span>
                                        </Button>
                                        <Button
                                            variant="light"
                                            className="border rounded-3 px-3 py-2 fw-medium text-secondary d-flex align-items-center gap-2"
                                            onClick={() => fetchListUsers()}
                                        >
                                            <i className="bi bi-x-lg"></i>
                                            <span>Hủy</span>
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                            <div>
                                <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                                    <i className="bi bi-people-fill text-primary fs-5"></i>
                                    Danh sách người dùng ({listUsers.length})
                                </h6>
                            </div>
                            <div className="action-buttons d-flex gap-2">
                                <Button
                                    variant="primary"
                                    className="rounded-3 px-3 py-2 fw-semibold d-flex align-items-center gap-2"
                                    onClick={() => setShowAddModal(true)}
                                >
                                    <i className="bi bi-plus-lg"></i>
                                    <span>Thêm người dùng</span>
                                </Button>
                                <Button
                                    variant="outline-danger"
                                    className="rounded-3 px-3 py-2 fw-semibold d-flex align-items-center gap-2"
                                    onClick={() => setShowDeleteModal(true)}
                                    disabled={listUsersToDelete.length === 0}
                                >
                                    <i className="bi bi-trash3"></i>
                                    <span>Xóa ({listUsersToDelete.length})</span>
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Table Section */}
                    <div className="table-responsive">
                        <table className="table modern-table mb-0">
                            <thead>
                                <tr>
                                    <th width="50">
                                        <div className="custom-checkbox">
                                            <input
                                                type="checkbox"
                                                id="selectAll"
                                                onChange={(e) => {
                                                    const isChecked = e.target.checked;
                                                    const newCheckedItems = {};
                                                    const newSelectedUsers = [];

                                                    listUsers.forEach(user => {
                                                        newCheckedItems[user.userCode] = isChecked;
                                                        if (isChecked) {
                                                            newSelectedUsers.push(user);
                                                        }
                                                    });

                                                    setCheckedItems(newCheckedItems);
                                                    setListUsersToDelete(newSelectedUsers);
                                                }}
                                            />
                                        </div>
                                    </th>
                                    <th>STT</th>
                                    <th>Mã người dùng</th>
                                    <th>Mã thẻ RFID</th>
                                    <th>Họ tên</th>
                                    <th>Giới tính</th>
                                    <th>Chức vụ</th>
                                    <th width="120">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {listUsers && listUsers.length > 0 ? (
                                    listUsers.map((item, index) => {
                                        const isHexRfid = typeof item?.userCode === 'string' && /^[0-9A-Fa-f]{8}$/.test(item?.userCode) && /[A-Fa-f]/.test(item?.userCode);
                                        const rfidVal = item?.rfidCard || item?.userDetail?.rfidCard || (isHexRfid ? item?.userCode : null);
                                        return (
                                        <tr key={`user-${item.userCode}-${index}`}>
                                            <td>
                                                <div className="custom-checkbox">
                                                    <input
                                                        type="checkbox"
                                                        id={`checkbox-${item.userCode}`}
                                                        checked={checkedItems[item.userCode] || false}
                                                        onChange={() => handleAddUserToListToDelete(item.userCode, item)}
                                                    />
                                                </div>
                                            </td>
                                            <td>
                                                <span className="fw-medium text-secondary">{index + 1}</span>
                                            </td>
                                            <td>
                                                <span className="user-code font-monospace fw-bold">{item?.userCode}</span>
                                            </td>
                                            <td>
                                                {rfidVal ? (
                                                    <span className="badge bg-light text-primary border font-monospace px-2 py-1 shadow-sm">
                                                        <i className="bi bi-broadcast me-1"></i>{rfidVal}
                                                    </span>
                                                ) : (
                                                    <span className="badge bg-light text-secondary border font-monospace px-2 py-1">
                                                        Chưa gán
                                                    </span>
                                                )}
                                            </td>
                                            <td>
                                                <span className="user-name">
                                                    {item?.userDetail?.name || 'Không có tên'}
                                                </span>
                                            </td>
                                            <td>
                                                <span className={`gender-badge ${item?.userDetail?.gender ? 'male' : 'female'}`}>
                                                    {item?.userDetail?.gender ? 'Nam' : 'Nữ'}
                                                </span>
                                            </td>
                                            <td>
                                                <span className="role-badge">
                                                    {item?.userDetail?.role || 'Người dùng'}
                                                </span>
                                            </td>
                                            <td>
                                                <div className="action-buttons d-flex gap-2">
                                                    <button
                                                        className="btn btn-sm btn-light border text-primary rounded-2 p-1.5"
                                                        onClick={() => handleShowEditDirect(item)}
                                                        title="Chỉnh sửa thông tin"
                                                    >
                                                        <i className="bi bi-pencil-square"></i>
                                                    </button>
                                                    <button
                                                        className="btn btn-sm btn-light border text-success rounded-2 p-1.5"
                                                        onClick={() => handleShowDetailModal(item)}
                                                        title="Xem chi tiết"
                                                    >
                                                        <i className="bi bi-eye"></i>
                                                    </button>
                                                    <button
                                                        className="btn btn-sm btn-light border text-danger rounded-2 p-1.5"
                                                        onClick={() => handleShowDeleteModal(item)}
                                                        title="Xóa người dùng"
                                                    >
                                                        <i className="bi bi-trash3"></i>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={8} className="text-center py-5">
                                            <div className="empty-state">
                                                <i className="fas fa-users fa-3x text-muted mb-3"></i>
                                                <h5 className="text-muted">Không có dữ liệu</h5>
                                                <p className="text-muted">Chưa có người dùng nào trong hệ thống</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 0 && (
                        <div className='user-footer'>
                            <ReactPaginate
                                nextLabel={<><i className="fas fa-chevron-right"></i> Sau</>}
                                onPageChange={handlePageClick}
                                pageRangeDisplayed={3}
                                marginPagesDisplayed={2}
                                pageCount={totalPages}
                                previousLabel={<>Trước <i className="fas fa-chevron-left"></i></>}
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
            {(() => {
                const isHexRfid = typeof dataDetail?.userCode === 'string' && /^[0-9A-Fa-f]{8}$/.test(dataDetail?.userCode) && /[A-Fa-f]/.test(dataDetail?.userCode);
                const displayRfidCard = dataDetail?.rfidCard ||
                    dataDetail?.userDetail?.rfidCard ||
                    (isHexRfid ? dataDetail?.userCode : null) ||
                    'Chưa liên kết thẻ RFID';
                const displayUserCode = (dataDetail?.legacyUserAccountCode && isHexRfid)
                    ? dataDetail.legacyUserAccountCode
                    : (dataDetail?.userCode && !isHexRfid ? dataDetail.userCode : (dataDetail?.legacyUserAccountCode || dataDetail?.userCode || 'Chưa cập nhật'));
                const vehicles = dataDetail?.vehicles || dataDetail?.Vehicles || dataDetail?.userDetail?.vehicles || [];
                const vehiclesInStation = vehicles.filter(v => Boolean(v.inStation));
                const walletBalance = dataDetail?.eWallet?.balance ?? dataDetail?.balance ?? dataDetail?.wallet?.balance ?? 0;
                const walletStatus = dataDetail?.eWallet?.status || dataDetail?.status || 'Active';
                const walletId = dataDetail?.ewalletId || dataDetail?.eWallet?.ewalletId || dataDetail?.wallet?.legacyEwalletId || (dataDetail?.userId ? `EW-${dataDetail.userId}` : 'EW-101');
                const lastTxDate = dataDetail?.lastTransactionDate || dataDetail?.wallet?.lastTransactionAt;
                const activePkg = dataDetail?.activePackage || dataDetail?.userDetail?.activePackage;
                const recentSessions = dataDetail?.recentSessions || [];
                const avatarSrc = dataDetail?.faceImage?.imageUrl || (typeof dataDetail?.faceImage === 'string' && dataDetail.faceImage.startsWith('http') ? dataDetail.faceImage : null);

                return (
                    <Modal
                        size='xl'
                        show={showDetailModal && Boolean(dataDetail)}
                        onHide={() => setShowDetailModal(false)}
                        centered
                        className="modern-user-detail-modal"
                    >
                        <Modal.Header closeButton>
                            <Modal.Title className="fw-bold fs-6 text-dark d-flex align-items-center gap-2">
                                <i className="bi bi-person-badge-fill text-primary fs-5"></i>
                                Hồ sơ chi tiết người dùng
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            {/* Profile Header Summary Banner */}
                            <div className="profile-header-banner">
                                <div className="d-flex flex-column flex-md-row align-items-center gap-4">
                                    <div className="detail-avatar-container">
                                        {avatarSrc ? (
                                            <img
                                                src={avatarSrc}
                                                alt="Avatar"
                                                onClick={() => setPreviewModalImage(avatarSrc)}
                                                style={{ cursor: 'pointer' }}
                                                title="Nhấn để phóng to ảnh"
                                                onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                                            />
                                        ) : null}
                                        <div
                                            className="avatar-fallback"
                                            style={{ display: avatarSrc ? 'none' : 'flex' }}
                                        >
                                            {(dataDetail.name || 'U').charAt(0).toUpperCase()}
                                        </div>
                                    </div>

                                    <div className="flex-grow-1 text-center text-md-start">
                                        <div className="d-flex align-items-center gap-2 flex-wrap justify-content-center justify-content-md-start mb-1">
                                            <h4 className="fw-bold mb-0 text-dark">{dataDetail.name || dataDetail.fullName || 'Chưa cập nhật tên'}</h4>
                                            <Badge bg="primary" className="px-2.5 py-1.5 rounded-pill">
                                                <i className="bi bi-shield-check me-1"></i>
                                                {dataDetail.role || dataDetail.Group?.name || 'Người dùng'}
                                            </Badge>
                                            <span className="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1.5 rounded-pill">
                                                <i className="bi bi-check-circle-fill me-1"></i>Tài khoản hoạt động
                                            </span>
                                            {vehiclesInStation.length > 0 && (
                                                <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2.5 py-1.5 rounded-pill">
                                                    <i className="bi bi-p-circle-fill me-1"></i>Đang trong bãi ({vehiclesInStation.map(v => v.inStation).join(', ')})
                                                </span>
                                            )}
                                        </div>

                                        <p className="text-secondary small mb-3">
                                            <i className="bi bi-envelope me-1"></i>{dataDetail.email || 'Chưa có email'} &nbsp;|&nbsp;
                                            <i className="bi bi-telephone ms-1 me-1"></i>{dataDetail.phoneNumber || 'Chưa có SĐT'} &nbsp;|&nbsp;
                                            <i className="bi bi-geo-alt ms-1 me-1"></i>{dataDetail.address || 'TP. Hồ Chí Minh'}
                                        </p>

                                        {/* Distinction between User Code and RFID Card */}
                                        <div className="d-flex align-items-center gap-3 flex-wrap justify-content-center justify-content-md-start">
                                            <div className="identifier-chip user-chip" title="Mã số người dùng / Sinh viên / Tài khoản">
                                                <i className="bi bi-person-vcard text-primary fs-4"></i>
                                                <div>
                                                    <div className="chip-label text-primary">Mã người dùng (User ID)</div>
                                                    <div className="chip-value text-dark">{displayUserCode}</div>
                                                </div>
                                            </div>

                                            <div className="identifier-chip rfid-chip" title="Mã thẻ thông minh RFID quét tại cổng vào/ra">
                                                <i className="bi bi-broadcast text-success fs-4"></i>
                                                <div>
                                                    <div className="chip-label text-success">Mã thẻ RFID (Smartcard UID)</div>
                                                    <div className="chip-value text-success">{displayRfidCard}</div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Quick Wallet Glance */}
                                    <div className="quick-stat-box d-none d-lg-flex flex-column justify-content-center">
                                        <div className="d-flex align-items-center gap-2 text-muted small fw-semibold text-uppercase">
                                            <i className="bi bi-wallet2 text-success"></i> Số dư ví điện tử
                                        </div>
                                        <div className="fs-5 fw-bold text-success font-monospace mt-1">
                                            {Number(walletBalance).toLocaleString('vi-VN')} VNĐ
                                        </div>
                                        <div className="text-secondary" style={{ fontSize: '0.75rem' }}>
                                            Mã ví: <span className="font-monospace fw-semibold text-dark">{walletId}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Navigation Tabs */}
                            <Nav variant="pills" className="custom-detail-nav" activeKey={activeDetailTab} onSelect={(k) => setActiveDetailTab(k)}>
                                <Nav.Item>
                                    <Nav.Link eventKey="profile">
                                        <i className="bi bi-person-lines-fill"></i> Thông tin cá nhân
                                    </Nav.Link>
                                </Nav.Item>
                                <Nav.Item>
                                    <Nav.Link eventKey="vehicles">
                                        <i className="bi bi-car-front-fill"></i> Phương tiện đã đăng ký ({vehicles.length})
                                    </Nav.Link>
                                </Nav.Item>
                                <Nav.Item>
                                    <Nav.Link eventKey="wallet">
                                        <i className="bi bi-wallet2"></i> Ví điện tử & Tài chính
                                    </Nav.Link>
                                </Nav.Item>
                                <Nav.Item>
                                    <Nav.Link eventKey="history">
                                        <i className="bi bi-clock-history"></i> Hoạt động gửi xe ({recentSessions.length})
                                    </Nav.Link>
                                </Nav.Item>
                                <Nav.Item>
                                    <Nav.Link eventKey="face">
                                        <i className="bi bi-camera"></i> Nhận diện Face ID <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle ms-1" style={{ fontSize: '0.68rem' }}>Đang phát triển</span>
                                    </Nav.Link>
                                </Nav.Item>
                            </Nav>

                            {/* TAB 1: Profile & Account Information */}
                            {activeDetailTab === 'profile' && (
                                <Row className="g-3">
                                    <Col md={4}>
                                        <div className="detail-info-card">
                                            <div className="info-label text-primary">
                                                <i className="bi bi-person-badge"></i> Mã người dùng
                                            </div>
                                            <div className="info-value font-monospace text-primary">{displayUserCode}</div>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="detail-info-card">
                                            <div className="info-label text-success">
                                                <i className="bi bi-broadcast"></i> Mã thẻ RFID
                                            </div>
                                            <div className="info-value font-monospace text-success">{displayRfidCard}</div>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="detail-info-card">
                                            <div className="info-label">
                                                <i className="bi bi-person"></i> Họ và tên
                                            </div>
                                            <div className="info-value">{dataDetail.name || 'Chưa cập nhật'}</div>
                                        </div>
                                    </Col>

                                    <Col md={4}>
                                        <div className="detail-info-card">
                                            <div className="info-label">
                                                <i className="bi bi-telephone"></i> Số điện thoại
                                            </div>
                                            <div className="info-value">{dataDetail.phoneNumber || 'Chưa cập nhật'}</div>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="detail-info-card">
                                            <div className="info-label">
                                                <i className="bi bi-envelope"></i> Email
                                            </div>
                                            <div className="info-value">{dataDetail.email || 'Chưa cập nhật'}</div>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="detail-info-card">
                                            <div className="info-label">
                                                <i className="bi bi-gender-ambiguous"></i> Giới tính
                                            </div>
                                            <div className="info-value">{dataDetail.gender === true || dataDetail.gender === 'Nam' ? 'Nam' : 'Nữ'}</div>
                                        </div>
                                    </Col>

                                    <Col md={4}>
                                        <div className="detail-info-card">
                                            <div className="info-label">
                                                <i className="bi bi-calendar-event"></i> Ngày sinh
                                            </div>
                                            <div className="info-value">
                                                {dataDetail.dateOfBirth ? (() => {
                                                    try {
                                                        const d = new Date(dataDetail.dateOfBirth);
                                                        return isNaN(d.getTime()) ? dataDetail.dateOfBirth : d.toLocaleDateString('vi-VN');
                                                    } catch {
                                                        return dataDetail.dateOfBirth;
                                                    }
                                                })() : 'Chưa cập nhật'}
                                            </div>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="detail-info-card">
                                            <div className="info-label">
                                                <i className="bi bi-geo-alt"></i> Địa chỉ cư trú
                                            </div>
                                            <div className="info-value">{dataDetail.address || 'TP. Hồ Chí Minh'}</div>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="detail-info-card">
                                            <div className="info-label">
                                                <i className="bi bi-shield"></i> Chức vụ / Phân loại
                                            </div>
                                            <div className="info-value">{dataDetail.role || dataDetail.Group?.name || 'Khách hàng'}</div>
                                        </div>
                                    </Col>

                                    {/* Active Package Banner */}
                                    <Col md={12}>
                                        <div className="p-3 rounded-3 border bg-white d-flex align-items-center justify-content-between flex-wrap gap-3">
                                            <div className="d-flex align-items-center gap-3">
                                                <div className="rounded-circle bg-primary bg-opacity-10 p-3 text-primary">
                                                    <i className="bi bi-bookmark-star fs-4"></i>
                                                </div>
                                                <div>
                                                    <div className="text-secondary small fw-semibold text-uppercase">Gói cước bãi xe đang sử dụng</div>
                                                    <div className="fw-bold text-dark fs-6">
                                                        {activePkg?.packageName || activePkg?.name || 'Gói gửi xe theo lượt / Ví điện tử'}
                                                    </div>
                                                    {activePkg?.expiresAt && (
                                                        <div className="small text-muted">
                                                            Hạn sử dụng đến: {new Date(activePkg.expiresAt).toLocaleDateString('vi-VN')}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <div>
                                                <span className={`badge ${activePkg?.status === 'ACTIVE' ? 'bg-success' : 'bg-secondary'} px-3 py-2 rounded-pill`}>
                                                    {activePkg?.status === 'ACTIVE' ? 'Đang kích hoạt' : 'Tiêu chuẩn'}
                                                </span>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>
                            )}

                            {/* TAB 2: Registered Vehicles */}
                            {activeDetailTab === 'vehicles' && (
                                <div>
                                    {vehicles && vehicles.length > 0 ? (
                                        <Row className="g-3">
                                            {vehicles.map((vh, vIdx) => {
                                                const plate = vh.licensePlate || vh.plate || vh.plateNumber || 'Chưa đăng ký biển';
                                                const brandName = vh.brand || vh.manufacture || 'Honda';
                                                const modelName = vh.modelCode || vh.model || 'Tiêu chuẩn';
                                                const colorName = vh.color || 'Chưa cập nhật';
                                                const capacityVal = vh.capacity ? `${vh.capacity} cc` : 'N/A';
                                                const isInLot = Boolean(vh.inStation);
                                                const photos = Array.isArray(vh.url) ? vh.url : (vh.url ? [vh.url] : []);

                                                return (
                                                    <Col md={6} key={`vh-${plate}-${vIdx}`}>
                                                        <div className="vehicle-detail-card h-100">
                                                            <div className="d-flex align-items-start justify-content-between mb-3 flex-wrap gap-2">
                                                                <div>
                                                                    <div className="license-plate-ui">{plate}</div>
                                                                    <div className="fw-bold text-dark fs-6 mt-2">
                                                                        {brandName} {modelName}
                                                                    </div>
                                                                </div>
                                                                <div className="text-end">
                                                                    {isInLot ? (
                                                                        <span className="badge bg-success px-2.5 py-1.5 rounded-pill d-inline-flex align-items-center gap-1">
                                                                            <i className="bi bi-p-circle-fill"></i> Trong bãi ({vh.inStation})
                                                                        </span>
                                                                    ) : (
                                                                        <span className="badge bg-secondary-subtle text-secondary px-2.5 py-1.5 rounded-pill">
                                                                            Ngoài bãi
                                                                        </span>
                                                                    )}
                                                                    <div className="small text-muted mt-1">Chủ xe: {vh.ownerName || dataDetail.name}</div>
                                                                </div>
                                                            </div>

                                                            <div className="row g-2 small text-secondary border-top pt-2">
                                                                <div className="col-6">
                                                                    <span className="text-muted">Màu xe:</span> <strong className="text-dark">{colorName}</strong>
                                                                </div>
                                                                <div className="col-6">
                                                                    <span className="text-muted">Dung tích:</span> <strong className="text-dark">{capacityVal}</strong>
                                                                </div>
                                                                <div className="col-6">
                                                                    <span className="text-muted">Số khung:</span> <span className="font-monospace text-dark">{vh.chassisNumber || 'N/A'}</span>
                                                                </div>
                                                                <div className="col-6">
                                                                    <span className="text-muted">Số máy:</span> <span className="font-monospace text-dark">{vh.engineNumber || 'N/A'}</span>
                                                                </div>
                                                                <div className="col-12">
                                                                    <span className="text-muted">Cơ quan cấp:</span> <span className="text-dark">{vh.issuingAuthority || 'N/A'}</span>
                                                                </div>
                                                            </div>

                                                            {photos.length > 0 && (
                                                                <div className="mt-3 border-top pt-2">
                                                                    <div className="small text-muted fw-semibold mb-1">
                                                                        <i className="bi bi-images me-1"></i>Ảnh giấy tờ & biển số ({photos.length}):
                                                                    </div>
                                                                    <div className="vehicle-thumb-list">
                                                                        {photos.map((pUrl, pIdx) => (
                                                                            <img
                                                                                key={`photo-${pIdx}`}
                                                                                src={pUrl}
                                                                                alt={`Vehicle doc ${pIdx + 1}`}
                                                                                className="vehicle-thumb"
                                                                                onClick={() => setPreviewModalImage(pUrl)}
                                                                                title="Nhấn để phóng to ảnh"
                                                                            />
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </Col>
                                                );
                                            })}
                                        </Row>
                                    ) : (
                                        <div className="text-center py-5 bg-white rounded-3 border">
                                            <i className="bi bi-car-front fa-3x text-muted mb-3 d-block"></i>
                                            <h6 className="text-secondary fw-semibold">Chưa có phương tiện đăng ký</h6>
                                            <p className="text-muted small">Người dùng này chưa đăng ký phương tiện nào trong hệ thống.</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* TAB 3: E-Wallet */}
                            {activeDetailTab === 'wallet' && (
                                <Row className="g-4 align-items-center">
                                    <Col lg={6}>
                                        <div className="wallet-card-visual">
                                            <div className="d-flex justify-content-between align-items-center mb-4">
                                                <div className="wallet-chip"></div>
                                                <i className="bi bi-broadcast fs-3 opacity-75"></i>
                                            </div>
                                            <div className="text-uppercase small opacity-75 fw-semibold mb-1">Số dư khả dụng ví điện tử</div>
                                            <div className="wallet-balance-num font-monospace mb-4">
                                                {Number(walletBalance).toLocaleString('vi-VN')} <span className="fs-5 opacity-75">VNĐ</span>
                                            </div>
                                            <div className="d-flex justify-content-between align-items-end">
                                                <div>
                                                    <div className="small opacity-75" style={{ fontSize: '0.7rem' }}>CHỦ TÀI KHOẢN</div>
                                                    <div className="fw-bold text-uppercase">{dataDetail.name || 'USER WALLET'}</div>
                                                </div>
                                                <div className="text-end font-monospace">
                                                    <div className="small opacity-75" style={{ fontSize: '0.7rem' }}>MÃ VÍ</div>
                                                    <div className="fw-semibold">{walletId}</div>
                                                </div>
                                            </div>
                                        </div>
                                    </Col>

                                    <Col lg={6}>
                                        <div className="d-flex flex-column gap-3">
                                            <div className="detail-info-card">
                                                <div className="info-label text-success">
                                                    <i className="bi bi-check-circle"></i> Trạng thái ví
                                                </div>
                                                <div className="info-value text-success">
                                                    {walletStatus === 'Active' ? 'Đang hoạt động (Sẵn sàng trừ phí tự động)' : walletStatus}
                                                </div>
                                            </div>

                                            <div className="detail-info-card">
                                                <div className="info-label">
                                                    <i className="bi bi-clock"></i> Giao dịch phát sinh gần nhất
                                                </div>
                                                <div className="info-value">
                                                    {lastTxDate ? (() => {
                                                        try {
                                                            const d = new Date(lastTxDate);
                                                            return isNaN(d.getTime()) ? lastTxDate : d.toLocaleString('vi-VN');
                                                        } catch {
                                                            return lastTxDate;
                                                        }
                                                    })() : 'Chưa có giao dịch gần đây'}
                                                </div>
                                            </div>

                                            <div className="detail-info-card">
                                                <div className="info-label">
                                                    <i className="bi bi-shield-lock"></i> Mã PIN & Bảo mật thanh toán
                                                </div>
                                                <div className="info-value text-secondary">
                                                    {dataDetail.securityCode ? 'Đã thiết lập mã PIN bảo mật cá nhân' : 'Chưa kích hoạt mã PIN'}
                                                </div>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>
                            )}

                            {/* TAB 4: Parking Activity */}
                            {activeDetailTab === 'history' && (
                                <div>
                                    {recentSessions && recentSessions.length > 0 ? (
                                        <div className="table-responsive bg-white rounded-3 border">
                                            <table className="table modern-table mb-0">
                                                <thead>
                                                    <tr>
                                                        <th>STT</th>
                                                        <th>Biển số xe</th>
                                                        <th>Thời gian vào</th>
                                                        <th>Thời gian ra</th>
                                                        <th>Vị trí / Trạm</th>
                                                        <th>Phí (VNĐ)</th>
                                                        <th>Trạng thái</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {recentSessions.map((ss, sIdx) => (
                                                        <tr key={`session-${sIdx}`}>
                                                            <td>{sIdx + 1}</td>
                                                            <td><span className="font-monospace fw-bold">{ss.licensePlate || 'N/A'}</span></td>
                                                            <td>{ss.enteredAt ? new Date(ss.enteredAt).toLocaleString('vi-VN') : 'N/A'}</td>
                                                            <td>{ss.exitedAt ? new Date(ss.exitedAt).toLocaleString('vi-VN') : (ss.status === 'IN' ? <span className="badge bg-success">Đang trong bãi</span> : 'N/A')}</td>
                                                            <td>{ss.parkingLotCode || ss.parkingSpot || 'Trạm chính'}</td>
                                                            <td className="font-monospace text-primary fw-semibold">{ss.cost ? Number(ss.cost).toLocaleString('vi-VN') : '0'} đ</td>
                                                            <td>
                                                                <span className={`badge ${ss.status === 'IN' ? 'bg-success' : 'bg-secondary'}`}>
                                                                    {ss.status === 'IN' ? 'Đang gửi' : 'Đã xuất bãi'}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <div className="text-center py-5 bg-white rounded-3 border">
                                            <i className="bi bi-clock-history fa-3x text-muted mb-3 d-block"></i>
                                            <h6 className="text-secondary fw-semibold">Chưa có lượt gửi xe nào ghi nhận</h6>
                                            <p className="text-muted small">Các lượt xe quét thẻ RFID ra vào bãi của người dùng này sẽ hiển thị tại đây.</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* TAB 5: Face ID - Đang phát triển */}
                            {activeDetailTab === 'face' && (
                                <div className="text-center py-5 bg-white rounded-3 border">
                                    <div className="rounded-circle bg-warning bg-opacity-10 d-inline-flex p-3 text-warning mb-3">
                                        <i className="bi bi-tools fs-2"></i>
                                    </div>
                                    <h5 className="fw-bold text-dark mb-2">Tính năng nhận diện Face ID đang phát triển</h5>
                                    <p className="text-muted small mx-auto" style={{ maxWidth: '520px' }}>
                                        Tính năng nhận diện khuôn mặt sinh trắc học qua camera AI tại cổng bãi xe hiện đang trong quá trình phát triển và hoàn thiện.
                                        Hiện tại hệ thống hoạt động ổn định và đối soát chính xác thông qua <strong>mã thẻ RFID</strong> và <strong>biển số xe đã đăng ký</strong>.
                                    </p>
                                    <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-3 py-2 rounded-pill font-monospace">
                                        <i className="bi bi-hourglass-split me-1"></i> Đang phát triển (Coming Soon)
                                    </span>
                                </div>
                            )}
                        </Modal.Body>
                        <Modal.Footer>
                            <Button variant="secondary" className="rounded-2 px-3 fw-medium" onClick={() => setShowDetailModal(false)}>
                                <i className="bi bi-x-lg me-1"></i> Đóng
                            </Button>
                            <Button
                                variant="primary"
                                className="rounded-2 px-4 fw-bold shadow-sm"
                                onClick={() => {
                                    const target = dataDetail || {};
                                    let bDateStr = '';
                                    if (target.dateOfBirth) {
                                        try {
                                            bDateStr = convertMongoDateToInputDate(new Date(target.dateOfBirth));
                                        } catch {
                                            bDateStr = '';
                                        }
                                    }
                                    const initialData = {
                                        userCode: displayUserCode || target.userCode || '',
                                        rfidCard: displayRfidCard !== 'Chưa liên kết thẻ RFID' ? displayRfidCard : (target.rfidCard || ''),
                                        name: target.name || target.fullName || target.userDetail?.name || '',
                                        phoneNumber: target.phoneNumber || target.userDetail?.phoneNumber || '',
                                        email: target.email || target.userDetail?.email || '',
                                        gender: (target.gender === true || target.userDetail?.gender === true || target.gender === 'Nam') ? 'Nam' : 'Nữ',
                                        dateOfBirth: bDateStr,
                                        address: target.address || target.userDetail?.address || '',
                                        password: '',
                                        repassword: '',
                                        faceImage: target.faceImage || null,
                                    };
                                    setDataBeforeEdit(target);
                                    setUserDataEdit(initialData);
                                    setIsSaveEditDisabled(false);
                                    setShowEditModal(true);
                                    setShowDetailModal(false);
                                }}
                            >
                                <i className="bi bi-pencil-square me-1"></i> Chỉnh sửa thông tin
                            </Button>
                        </Modal.Footer>
                    </Modal>
                );
            })()}

            {/* Lightbox Preview Modal for Vehicle/Face Photos */}
            <Modal
                show={Boolean(previewModalImage)}
                onHide={() => setPreviewModalImage(null)}
                centered
                size="lg"
            >
                <Modal.Header closeButton className="bg-light">
                    <Modal.Title className="fs-6 fw-bold">Xem ảnh chi tiết</Modal.Title>
                </Modal.Header>
                <Modal.Body className="text-center p-3 bg-dark">
                    <img
                        src={previewModalImage}
                        alt="Preview"
                        style={{ maxWidth: '100%', maxHeight: '75vh', objectFit: 'contain' }}
                        className="rounded-2 shadow"
                    />
                </Modal.Body>
            </Modal>

            {/* Edit user info */}
            <Modal
                size="xl"
                show={showEditModal && Boolean(dataDetail)}
                onHide={() => { setShowEditModal(false); setDataBeforeEdit({}); }}
                centered
            >
                <Modal.Header closeButton className="bg-light">
                    <Modal.Title className="fw-bold fs-6 text-dark d-flex align-items-center gap-2">
                        <i className="bi bi-pencil-square text-primary fs-5"></i>
                        Chỉnh sửa thông tin người dùng
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body className="p-4">
                    <div className='row g-3'>
                        <div className='col-md-6'>
                            <div className="row g-2 mb-3">
                                <div className="col-6">
                                    <Form.Label className="small text-secondary fw-semibold">
                                        <i className="bi bi-person-badge text-primary me-1"></i> Mã người dùng
                                    </Form.Label>
                                    <input
                                        type="text"
                                        value={userDataEdit.userCode || ''}
                                        readOnly
                                        className="form-control bg-light font-monospace fw-bold"
                                    />
                                </div>
                                <div className="col-6">
                                    <Form.Label className="small text-secondary fw-semibold">
                                        <i className="bi bi-broadcast text-success me-1"></i> Mã thẻ RFID
                                    </Form.Label>
                                    <input
                                        type="text"
                                        value={userDataEdit.rfidCard && !String(userDataEdit.rfidCard).toLowerCase().includes('chưa') ? userDataEdit.rfidCard : ''}
                                        onChange={(event) => handleOnchangeInputEdit(event.target.value.toUpperCase(), 'rfidCard')}
                                        className="form-control font-monospace fw-bold text-success"
                                        placeholder="Nhập / quét mã thẻ RFID"
                                    />
                                </div>
                            </div>
                            <div className="form-group mb-3">
                                <Form.Label className="small text-secondary fw-semibold">Họ tên người dùng</Form.Label>
                                <input
                                    type="text"
                                    value={userDataEdit.name || ''}
                                    className={validInputEdit.name === true ? 'form-control' : 'form-control is-invalid'}
                                    onChange={(event) => handleOnchangeInputEdit(event.target.value, 'name')}
                                    placeholder="Nhập họ tên"
                                />
                            </div>
                            <div className="form-group mb-3">
                                <Form.Label className="small text-secondary fw-semibold">Số điện thoại</Form.Label>
                                <input
                                    type="text"
                                    value={userDataEdit.phoneNumber || ''}
                                    className={validInputEdit.phoneNumber === true ? 'form-control' : 'form-control is-invalid'}
                                    onChange={(event) => handleOnchangeInputEdit(event.target.value, 'phoneNumber')}
                                    placeholder="Nhập số điện thoại"
                                />
                            </div>
                            <div className="form-group mb-3">
                                <Form.Label className="small text-secondary fw-semibold">Email liên hệ</Form.Label>
                                <input
                                    type="email"
                                    value={userDataEdit.email || ''}
                                    className={validInputEdit.email === true ? 'form-control' : 'form-control is-invalid'}
                                    onChange={(event) => handleOnchangeInputEdit(event.target.value, 'email')}
                                    placeholder="Nhập email"
                                />
                            </div>
                            <div className="form-group mb-3">
                                <Form.Label className="small text-secondary fw-semibold d-block">Giới tính</Form.Label>
                                <div className="pt-1">
                                    <Form.Check
                                        inline
                                        type="radio"
                                        id="edit-client-gender-nam"
                                        name="gender"
                                        value="Nam"
                                        label="Nam"
                                        checked={userDataEdit.gender === 'Nam' || userDataEdit.gender === true}
                                        onChange={(event) => handleOnchangeInputEdit(event.target.value, "gender")}
                                    />
                                    <Form.Check
                                        inline
                                        type="radio"
                                        id="edit-client-gender-nu"
                                        name="gender"
                                        value="Nữ"
                                        label="Nữ"
                                        checked={userDataEdit.gender === 'Nữ' || userDataEdit.gender === false}
                                        onChange={(event) => handleOnchangeInputEdit(event.target.value, "gender")}
                                    />
                                </div>
                                {!validInputEdit.gender && <span className='text-danger small fst-italic'>Hãy chọn giới tính.</span>}
                            </div>
                        </div>

                        <div className='col-md-6'>
                            <div className="form-group mb-3">
                                <Form.Label className="small text-secondary fw-semibold">Ngày sinh</Form.Label>
                                <input
                                    type="date"
                                    value={userDataEdit.dateOfBirth || ''}
                                    className={validInputEdit.dateOfBirth === true ? 'form-control' : 'form-control is-invalid'}
                                    onChange={(event) => handleOnchangeInputEdit(event.target.value, 'dateOfBirth')}
                                />
                            </div>
                            <div className="form-group mb-3">
                                <Form.Label className="small text-secondary fw-semibold">Địa chỉ liên hệ</Form.Label>
                                <input
                                    type="text"
                                    value={userDataEdit.address || ''}
                                    className={validInputEdit.address === true ? 'form-control' : 'form-control is-invalid'}
                                    onChange={(event) => handleOnchangeInputEdit(event.target.value, 'address')}
                                    placeholder="Nhập địa chỉ"
                                />
                            </div>
                            <div className="form-group mb-3">
                                <Form.Label className="small text-secondary fw-semibold">Đổi mật khẩu (tùy chọn)</Form.Label>
                                <div className='d-flex'>
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={userDataEdit.password || ''}
                                        placeholder="Để trống nếu không muốn đổi mật khẩu"
                                        className={validInputEdit.password === true ? 'form-control' : 'form-control is-invalid'}
                                        onChange={(event) => handleOnchangeInputEdit(event.target.value, 'password')}
                                    />
                                    <Button
                                        variant="outline-secondary"
                                        className="password-toggle-btn ms-2"
                                        onClick={togglePasswordVisibility}
                                    >
                                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                                    </Button>
                                </div>
                            </div>
                            <div className="form-group mb-3">
                                <Form.Label className="small text-secondary fw-semibold">Xác nhận mật khẩu mới</Form.Label>
                                <div className='d-flex'>
                                    <input
                                        type={showRePassword ? 'text' : 'password'}
                                        value={userDataEdit.repassword || ''}
                                        placeholder="Nhập lại mật khẩu mới nếu có đổi"
                                        className={validInputEdit.repassword === true ? 'form-control' : 'form-control is-invalid'}
                                        onChange={(event) => handleOnchangeInputEdit(event.target.value, 'repassword')}
                                    />
                                    <Button
                                        variant="outline-secondary"
                                        className="password-toggle-btn ms-2"
                                        onClick={toggleRePasswordVisibility}
                                    >
                                        {showRePassword ? <FaEyeSlash /> : <FaEye />}
                                    </Button>
                                </div>
                            </div>
                            <div className='form-group mb-3'>
                                <Form.Label className="small text-secondary fw-semibold">Ảnh đại diện</Form.Label>
                                <div className="mb-2" style={{
                                    width: '140px',
                                    height: '140px',
                                    borderRadius: '10px',
                                    border: '1px solid #cbd5e1',
                                    overflow: 'hidden',
                                    backgroundColor: '#f8fafc',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}>
                                    <Image
                                        src={faceImageEditShow || dataBeforeEdit?.faceImage || faceImageDefault}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                        alt="Avatar"
                                        onError={(e) => { e.target.src = faceImageDefault; }}
                                    />
                                </div>
                                <input
                                    type='file'
                                    className="form-control form-control-sm"
                                    accept="image/*"
                                    onChange={(event) => handleOnchangeInputEdit(event.target.files[0], 'faceImage')}
                                />
                            </div>
                        </div>
                    </div>
                </Modal.Body>
                <Modal.Footer className="bg-light">
                    <Button variant="secondary" className="rounded-2 px-3 fw-medium" onClick={() => setShowEditModal(false)}>
                        Hủy
                    </Button>
                    <Button variant="primary" className="rounded-2 px-4 fw-bold shadow-sm" onClick={() => handleEditUser()} disabled={isSaveEditDisabled}>
                        Lưu thay đổi
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Add User Modal */}
            <Modal show={showAddModal} onHide={() => { setShowAddModal(false); setFaceIamgeAdd("") }} size="lg" centered dialogClassName="add-user-modal">
                <Modal.Header closeButton className="bg-light border-bottom py-3 px-4">
                    <Modal.Title className="fw-bold fs-5 text-dark d-flex align-items-center gap-2">
                        <i className="bi bi-person-plus-fill text-primary fs-4"></i>
                        Thêm người dùng mới
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body className="p-4">
                    <div className="row g-3">
                        {/* Cột trái: Thông tin cá nhân */}
                        <div className="col-md-6">
                            <div className="mb-3">
                                <Form.Label className="fw-semibold small text-secondary">
                                    <i className="bi bi-person-vcard me-2 text-primary"></i>Mã người dùng <span className="text-danger">*</span>
                                </Form.Label>
                                <input
                                    type="text"
                                    className={validInput.userCode === true ? 'form-control rounded-3' : 'form-control rounded-3 is-invalid'}
                                    placeholder="Nhập mã người dùng (8 chữ số)"
                                    onChange={(event) => handleOnchangeInput(event.target.value, "userCode")}
                                />
                            </div>

                            <div className="mb-3">
                                <Form.Label className="fw-semibold small text-secondary">
                                    <i className="bi bi-person-fill me-2 text-primary"></i>Họ tên <span className="text-danger">*</span>
                                </Form.Label>
                                <input
                                    type="text"
                                    className={validInput.name === true ? 'form-control rounded-3' : 'form-control rounded-3 is-invalid'}
                                    placeholder="Nhập họ và tên"
                                    onChange={(event) => handleOnchangeInput(event.target.value, "name")}
                                />
                            </div>

                            <div className="mb-3">
                                <Form.Label className="fw-semibold small text-secondary">
                                    <i className="bi bi-telephone-fill me-2 text-primary"></i>Số điện thoại <span className="text-danger">*</span>
                                </Form.Label>
                                <input
                                    type="text"
                                    className={validInput.phoneNumber === true ? 'form-control rounded-3' : 'form-control rounded-3 is-invalid'}
                                    placeholder="Nhập số điện thoại"
                                    onChange={(event) => handleOnchangeInput(event.target.value, "phoneNumber")}
                                />
                            </div>

                            <div className="mb-3">
                                <Form.Label className="fw-semibold small text-secondary">
                                    <i className="bi bi-envelope-fill me-2 text-primary"></i>Email <span className="text-danger">*</span>
                                </Form.Label>
                                <input
                                    type="email"
                                    className={validInput.email === true ? 'form-control rounded-3' : 'form-control rounded-3 is-invalid'}
                                    placeholder="example@gmail.com"
                                    onChange={(event) => handleOnchangeInput(event.target.value, "email")}
                                />
                            </div>
                        </div>

                        {/* Cột phải: Giới tính & Ảnh đại diện */}
                        <div className="col-md-6">
                            <div className="mb-3">
                                <Form.Label className="fw-semibold small text-secondary mb-2">
                                    <i className="bi bi-gender-ambiguous me-2 text-primary"></i>Giới tính <span className="text-danger">*</span>
                                </Form.Label>
                                <div className="d-flex gap-3 bg-light p-2 rounded-3 border">
                                    <Form.Check
                                        type="radio"
                                        name="gender"
                                        id="gender-nam"
                                        value="Nam"
                                        label="Nam"
                                        className="fw-semibold"
                                        checked={userData.gender === 'Nam'}
                                        onChange={(event) => handleOnchangeInput(event.target.value, "gender")}
                                    />
                                    <Form.Check
                                        type="radio"
                                        name="gender"
                                        id="gender-nu"
                                        value="Nữ"
                                        label="Nữ"
                                        className="fw-semibold"
                                        checked={userData.gender === 'Nữ'}
                                        onChange={(event) => handleOnchangeInput(event.target.value, "gender")}
                                    />
                                </div>
                                {validInput.gender === false &&
                                    <small className="text-danger mt-1 d-block">Hãy chọn giới tính.</small>
                                }
                            </div>

                            <div className="mb-3">
                                <Form.Label className="fw-semibold small text-secondary mb-2">
                                    <i className="bi bi-camera-fill me-2 text-primary"></i>Ảnh đại diện <span className="text-danger">*</span>
                                </Form.Label>
                                <div className="avatar-upload-box d-flex align-items-center justify-content-center mb-2">
                                    {faceImageAdd ? (
                                        <Image
                                            src={faceImageAdd}
                                            className="w-100 h-100 rounded-3"
                                            style={{ objectFit: 'cover' }}
                                            alt="Preview"
                                        />
                                    ) : (
                                        <div className="text-center p-3 text-muted">
                                            <i className="bi bi-cloud-arrow-up-fill display-5 text-primary opacity-50 mb-1 d-block"></i>
                                            <span className="small fw-semibold">Chọn hoặc kéo thả ảnh đại diện vào đây</span>
                                        </div>
                                    )}
                                </div>
                                <input
                                    type='file'
                                    className="form-control form-control-sm rounded-3"
                                    accept="image/*"
                                    onChange={(event) => handleOnchangeInput(event.target.files[0], 'faceImage')}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Bulk upload section */}
                    <div className="excel-upload-card mt-3">
                        <h6 className="fw-bold text-success mb-2 d-flex align-items-center gap-2">
                            <i className="bi bi-file-earmark-excel-fill fs-5"></i>
                            Thêm danh sách người dùng từ file Excel
                        </h6>
                        <div className="row align-items-center g-2">
                            <div className="col-md-8">
                                <input
                                    type="file"
                                    accept=".xlsx,.xls"
                                    className="form-control form-control-sm rounded-3 bg-white"
                                    ref={fileInputRef}
                                    onChange={(event) => setFileUsers(event.target.files[0])}
                                />
                                <small className="text-muted" style={{ fontSize: '11px' }}>
                                    Hỗ trợ định dạng file Excel (.xlsx, .xls)
                                </small>
                            </div>
                            <div className="col-md-4">
                                <Button
                                    variant="success"
                                    className="w-100 rounded-3 fw-semibold btn-sm py-2 d-flex align-items-center justify-content-center gap-2"
                                    onClick={handleAddListUsers}
                                    disabled={!fileUsers}
                                >
                                    <i className="bi bi-upload"></i>
                                    Tải lên danh sách
                                </Button>
                            </div>
                        </div>
                    </div>
                </Modal.Body>
                <Modal.Footer className="border-top py-2 px-4">
                    <Button variant="outline-secondary" className="rounded-3 px-4" onClick={() => { setShowAddModal(false); setFaceIamgeAdd("") }}>
                        <i className="bi bi-x-lg me-1"></i>Hủy
                    </Button>
                    <Button variant="primary" className="rounded-3 px-4 fw-semibold" onClick={handleAddUser} disabled={isSaveDisabled}>
                        <i className="bi bi-person-plus-fill me-1"></i>Thêm người dùng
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
                        <i className="fas fa-trash me-2"></i>Xóa
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Modal xác nhận xóa một người dùng */}
            <Modal show={confirmDelete} onHide={() => setShowConfirmdelete(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <i className="fas fa-exclamation-triangle me-2 text-warning"></i>
                        Xác nhận xóa
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="text-center">
                        <i className="fas fa-user-times fa-4x text-danger mb-3"></i>
                        <h5>Bạn có chắc chắn muốn xóa người dùng?</h5>
                        <p className="text-muted">
                            Mã người dùng: <strong>{dataDetail.userCode}</strong>
                        </p>
                        <div className="alert alert-warning mt-3">
                            <i className="fas fa-exclamation-triangle me-2"></i>
                            <strong>Cảnh báo:</strong> Hành động này không thể hoàn tác.
                        </div>
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => { setShowConfirmdelete(false); setListUsersToDelete([]) }}>
                        <i className="fas fa-times me-2"></i>Hủy
                    </Button>
                    <Button variant="danger" onClick={() => handleDeleteAUser(dataDetail)}>
                        <i className="fas fa-trash me-2"></i>Xác nhận xóa
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
}

export default ListClients;
