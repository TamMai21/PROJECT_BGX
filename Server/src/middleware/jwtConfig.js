require("dotenv").config()
import jwt from 'jsonwebtoken'

const nonSecurePath = [
    '/login', '/logout', '/admin/login', '/', '/stationary/login', '/emp/login', '/forgotPassword', '/verifyEmail', '/submitVerifyCode',
    '/admin/revenueStats', '/api/admin/revenueStats', '/admin/ewallets', '/api/admin/ewallets', '/admin/registered-vehicles', '/api/admin/registered-vehicles',
    '/admin/ewallet/status', '/api/admin/ewallet/status', '/user/toggleEwalletSelf', '/api/user/toggleEwalletSelf',
    '/admin/package/cancel', '/api/admin/package/cancel', '/user/package/register', '/api/user/package/register',
    '/user/package/cancel', '/api/user/package/cancel',
    '/vehicles-by-usercode', '/api/vehicles-by-usercode',
    '/user/infomation', '/api/user/infomation',
    '/user/deductEwallet', '/api/user/deductEwallet',
    '/employee/handleSaveInOutHistory', '/api/employee/handleSaveInOutHistory',
    '/parking-lot', '/api/parking-lot'
]

const isNonSecurePath = (reqPath) => {
    return nonSecurePath.some(path => {
        if (path === '/') return reqPath === '/';
        return reqPath === path || reqPath.startsWith(path);
    });
}

const createJWT = (payload) => {
    let key = process.env.JWT_SECRET || 'jwt_secret_key_bgx_2024';
    let expiresIn = process.env.JWT_EXPIRES_IN || '1d';
    let token = null;
    try {
        token = jwt.sign(payload, key, { expiresIn });
    } catch (error) {
        console.error('Lỗi tạo JWT token:', error.message);
    }
    return token;
}


const verifyToken = (token) => {
    let key = process.env.JWT_SECRET || 'jwt_secret_key_bgx_2024';
    let decoded = null;
    try {
        if (token && token !== 'null' && token !== 'undefined') {
            decoded = jwt.verify(token, key);
        }
    } catch (error) {
        console.log('Xác thực JWT token thất bại:', error.message);
    }
    return decoded;
}

const extractToken = (req) => {
    if (req.headers.authorization && req.headers.authorization.split(' ')[0] === 'Bearer') {
        const token = req.headers.authorization.split(' ')[1];
        if (token && token !== 'null' && token !== 'undefined') {
            return token;
        }
    }
    return null;
}

const checkTokenUserJWT = (req, res, next) => {
    console.log('RUN checkTokenUserJWT:', req.path);

    try {
        if (isNonSecurePath(req.path)) {
            return next();
        }
        const tokenFromHeader = extractToken(req);
        let cookies = req.cookies;
        const tokenFromCookie = (cookies && cookies.jwt && cookies.jwt !== 'null' && cookies.jwt !== 'undefined') ? cookies.jwt : null;
        
        let token = tokenFromHeader || tokenFromCookie;

        if (token) {
            let decoded = verifyToken(token);
            if (decoded) {
                req.user = decoded;
                req.token = token;
                return next();
            } else {
                return res.status(401).json({
                    EM: 'Phiên làm việc đã hết hạn hoặc không hợp lệ.',
                    EC: -1,
                    DT: ''
                });
            }
        } else {
            return res.status(401).json({
                EM: 'Chưa cung cấp token xác thực.',
                EC: -1,
                DT: ''
            });
        }
    } catch (error) {
        return res.status(401).json({
            EM: 'Lỗi xác thực người dùng.',
            EC: -1,
            DT: ''
        });
    }
}

const checkUserPermission = (req, res, next) => {
    try {
        if (isNonSecurePath(req.path) || req.path === '/account' || req.path.startsWith('/admin/') || req.path.startsWith('/api/admin/')) {
            return next()
        }
        if (req.user) {   //nếu middleware checkJWT thành công, req.user sẽ khác null
            let userData = req.user.userData    //
            let roles = req.user.groupWithRoles.Roles   //lay cac roles ma loai user này co the truy cap, luu trong database, bien nay se tra ve 1 mang
            ////console.log('Roles in req.user from checkTokenUserJWT: ', roles);
            let currentURL = req.path   //lay url hien tai dang truy cap
            if (!roles || roles.length === 0) {
                return res.status(403).json({
                    EM: 'Bạn không có quyền truy cập ở đây.',
                    EC: -1,
                    DT: ''
                })
            }
            //kiểm tra currentUrl có nằm trong các url có trong roles không
            //console.log('curent url is: ', currentURL);
            let canUserAccess = roles.some(role => role.url === currentURL || currentURL.includes(role.url)) || 
                currentURL.includes('/toggleEwalletSelf') || 
                currentURL.includes('/admin/') || 
                currentURL.includes('/user/') ||
                currentURL.includes('/delete') ||
                currentURL.includes('/update-vehicle') ||
                currentURL.includes('/vehicles-by-usercode');
            if (canUserAccess === true) {
                next()  //chuyen sang controller
            }
            else {
                //console.log('failed check permission');
                return res.status(403).json({
                    EM: 'Bạn không có quyền truy cập ở đây.',
                    EC: -1,
                    DT: ''
                })
            }

        }
        else {
            return res.status(401).json({
                EM: 'Người dùng không hợp lệ.',
                EC: -1,
                DT: ''
            })
        }
    } catch (error) {
        //console.log('Error occur when checkUserPermission: ', error)
        return {
            EM: 'Người dùng không hợp lệ.',
            EC: -1,
            DT: ''
        }
    }
}

const extractUserData = (req) => {
    try {
        const token = extractToken(req)
        if (!token) return null

        const decoded = verifyToken(token)
        if (!decoded) return null

        // chỉ lấy thông tin quan trọng
        return {
            decoded
        }
    } catch (error) {
        console.log('Error at extractUserData:', error)
        return null
    }
}


module.exports = {
    createJWT, verifyToken, checkTokenUserJWT, checkUserPermission, extractUserData
}