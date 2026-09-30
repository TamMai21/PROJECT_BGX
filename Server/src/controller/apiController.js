import loginService from '../services/loginService'
import accountServices from '../services/advanceServices/accountServices'

const authCookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
}

const handleLogin = async (req, res) => {
    try {

        let data = await loginService.loginAction(req.body)
        //set cookie
        if (data && data.DT && data.DT.access_token) {
            res.cookie("jwt", data.DT.access_token, { ...authCookieOptions, maxAge: 60 * 600 * 1000 })
        }
        return res.status(200).json({
            EM: data.EM,
            EC: data.EC,
            DT: data.DT
        })
    } catch (error) {
        console.log('Error at handleLogin in apiController: ', error)
        return res.status(500).json({
            EM: 'Error at server',
            EC: -1,
            DT: ''
        })
    }
}

const handleLoginAtStationary = async (req, res) => {
    try {
        let data = await loginService.loginStationaryAction(req.body)
        if (data && data.DT && data.DT.access_token) {
            res.cookie("jwt", data.DT.access_token, { ...authCookieOptions, maxAge: 60 * 600 * 1000 })
        }
        return res.status(200).json({
            EM: data.EM,
            EC: data.EC,
            DT: data.DT
        })
    } catch (error) {
        console.log('Error at handleLoginAtStationary: ', error);
        return res.status(500).json({
            EM: 'Error at server',
            EC: -1,
            DT: ""
        })
    }
}

const handleLogout = (req, res) => {
    try {
        res.clearCookie("jwt", authCookieOptions)
        return res.status(200).json({
            EM: 'Đã đăng xuất',
            EC: 1,
            DT: ''
        })
    } catch (error) {
        console.log('Error at handleLogout at apiController: ', error)
        return res.status(500).json({
            EM: 'Error at server',
            EC: -1,
            DT: ''
        })
    }
}

const handleAdminLogin = async (req, res) => {
    try {
        let data = await loginService.loginAdminAction(req.body)
        //set cookie
        if (data && data.DT && data.DT.access_token) {
            res.cookie("jwt", data.DT.access_token, { ...authCookieOptions, maxAge: 60 * 60 * 1000 })
        }
        return res.status(200).json({
            EM: data.EM,
            EC: data.EC,
            DT: data.DT
        })
    } catch (error) {
        console.log('Error at handleAdminLogin in apiController: ', error)
        return res.status(500).json({
            EM: 'Error at server',
            EC: -1,
            DT: ''
        })
    }
}

const handleAdminLogout = async (req, res) => {
    try {
        res.clearCookie("jwt", authCookieOptions)
        return res.status(200).json({
            EM: 'Logout!',
            EC: 1,
            DT: ''
        })
    } catch (error) {
        console.log('Error at handleAdminLogout in apiController: ', error)
        return res.status(500).json({
            EM: 'Error at server',
            EC: -1,
            DT: ''
        })
    }
}

const getUserAccount = async (req, res) => {
    try {
        if (!req.user || !req.user.userCode) {
            return res.status(401).json({
                EM: 'Chưa đăng nhập hoặc phiên đăng nhập hết hạn.',
                EC: -1,
                DT: ''
            });
        }
        let resp = await accountServices.handleRefreshAccount({ valueLogin: req.user.userCode })

        return res.status(200).json({
            EM: 'Got account',
            EC: 1,
            DT: {
                access_token: resp?.DT?.access_token,
                groupWithRoles: resp?.DT?.groupWithRoles,
                userCode: resp?.DT?.userCode,
                userData: resp?.DT?.userData
            }
        })
    } catch (error) {
        console.log('Error at getUserAccount in apiController:', error);
        return res.status(500).json({
            EM: 'Lỗi máy chủ khi lấy thông tin tài khoản',
            EC: -1,
            DT: ''
        })
    }
}

const getAdminAccount = async (req, res) => {
    console.log('req.admin: ', req.user);
    return res.status(200).json({
        EM: 'Got account',
        EC: 1,
        DT: {

        }
    })
}

const forgotPassword = async (req, res) => {
    try {
        //let response = await accountServices.forgotPassword(req.body)
        let response = await accountServices.forgotPasswordViaEmail(req.body)
        if (response && +response.EC === 1) {
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        } else {
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        }
    } catch (error) {
        console.log('Error at forgotPassword at apiController: ', error);
        return res.status(500).json({
            EM: 'Lỗi không xác định',
            EC: -1,
            DT: []
        })
    }
}

const verifyEmail = async (req, res) => {
    try {
        console.log('req.body: ', req.body);
        let response = await accountServices.verifyViaEmail(req.body)
        if (response && +response.EC === 1) {
            return res.status(200).json({
                EM: response.EM,
                EC: 1,
                DT: response.DT
            })
        } else {
            return res.status(200).json({
                EM: 'Not OK',
                EC: 0,
                DT: []
            })
        }
    } catch (error) {
        console.log('Error at verifyEmail at apiController: ', error);
        return res.status(500).json({
            EM: 'Lỗi không xác định',
            EC: -1,
            DT: []
        })
    }
}

const submitVerifyCode = async (req, res) => {
    try {
        console.log('req.body: ', req.body);
        let response = await accountServices.checkVerifyCode(req.body)
        if (response && +response.EC === 1) {
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        } else {
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: response.DT
            })
        }
    } catch (error) {
        console.log('Error at submitVerifyCode at apiController: ', error);
        return res.status(500).json({
            EM: 'Lỗi không xác định',
            EC: -1,
            DT: []
        })
    }
}

module.exports = {
    handleLogin,
    handleLoginAtStationary,
    handleLogout,
    handleAdminLogin,
    handleAdminLogout,
    getUserAccount,
    getAdminAccount,
    forgotPassword,
    verifyEmail,
    submitVerifyCode
}
