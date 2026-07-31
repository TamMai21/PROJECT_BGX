require("dotenv").config()
import jwt from 'jsonwebtoken'

const nonSecurePath = ['/login', '/logout', '/admin/login', '/', '/stationary/login', '/emp/login', '/forgotPassword', '/verifyEmail', '/submitVerifyCode',
    '/admin/revenueStats', '/api/admin/revenueStats', '/admin/ewallets', '/api/admin/ewallets', '/admin/registered-vehicles', '/api/admin/registered-vehicles',
    '/admin/ewallet/status', '/api/admin/ewallet/status', '/user/toggleEwalletSelf', '/api/user/toggleEwalletSelf',
    '/admin/package/cancel', '/api/admin/package/cancel', '/user/package/register', '/api/user/package/register',
    '/vehicles-by-usercode', '/api/vehicles-by-usercode'
]
//    '/user/infomation' '/user/deductEwallet',
const createJWT = (payload) => {
    //console.log('run into createJWT');
    let key = process.env.JWT_SECRET
    let token = null;
    try {
        token = jwt.sign(payload, key, {
            expiresIn: process.env.JWT_EXPIRES_IN
        })
    } catch (error) {
        //console.log('Error occured when create token at jwtConfig: ', error)
    }
    //console.log('ran createJWT. Now token is: ', token);
    return token
}


const verifyToken = (token) => {
    //console.log('run into verify Token');
    let key = process.env.JWT_SECRET
    let decoded = null; //giải mã hóa, verify token từ client
    try {
        decoded = jwt.verify(token, key)
    } catch (error) {
        //console.log('Error occured when verify token at jwtConfig: ', error)
    }
    return decoded;
}

const extractToken = (req) => {
    //console.log('run into extract token');
    ////console.log('Req in extract token: ', JSON.stringify(req.headers));
    //token đc gửi từ phần header có tag 'Authorization' ở phần header của http req trong network
    if (req.headers.authorization.split(' ')[0] === 'Bearer') {
        ////console.log('token is: ', req.headers.authorization.split(' ')[1]);
        return req.headers.authorization.split(' ')[1]  //lấy phần token ở sau
    }
    //console.log('token is null');
    return null
}

const checkTokenUserJWT = (req, res, next) => {
    // //console.log('run into checkTokenJWT');
    //ở đây ktra JWT trong cookie khi đc đưa lên server sau khi đã đăng nhập

    console.log('RUN checkTokenUserJWT');

    try {
        // //console.log(' Req.path is: ', req.path);
        if (nonSecurePath.includes(req.path)) {
            // //console.log('run into next in checkTokenUserJWT. Req.path is: ', req.path);
            //neu url hien tai thuoc nonSecurePath (nhung route ko can kiem tra) thi cho di tiep
            return next()
        }
        let cookies = req.cookies       //lay cookie
        const tokenFromHeader = extractToken(req)
        ////console.log('token from header of checkTokenUserJWT: ', tokenFromHeader);
        //ở đây nếu thuộc về case đăng nhập lần đầu thì sẽ trích jwt từ cookies, còn nếu đã đăng nhập trc đó mà jwt còn sống thì lấy ở đó
        if ((cookies && cookies.jwt) || tokenFromHeader) {
            ////console.log('run into decode stage. \ncookie: ', cookies.jwt, '\ntokenFromHeader: ', tokenFromHeader);  
            let token = cookies && cookies.jwt ? cookies.jwt : tokenFromHeader
            let decoded = verifyToken(token)
            // xac thuc token
            if (decoded) {
                req.user = decoded //req.user se chua toan bo data cua user
                req.token = token
                //console.log('passed checkTokenUserJWT');
                next()      //di tiep
            }
            else {
                //console.log('Token khong hop le')
                return res.status(401).json({
                    EM: 'Người dùng không hợp lệ.',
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
        //console.log('Error at checkTokenUserJWT: ', error)
        return res.status(401).json({
            EM: 'Người dùng không hợp lệ.',
            EC: -1,
            DT: ''
        })
    }
}

const checkUserPermission = (req, res, next) => {
    try {
        ////console.log(`run into checkPermission. Req is: ${req}`);
        ////console.log('check req.user from checkTokenUserJWT: ', JSON.stringify(req.user));
        //  || req.path === '/account'
        if (nonSecurePath.includes(req.path) || req.path === '/account' || req.path.startsWith('/admin/') || req.path.startsWith('/api/admin/')) {
            //neu url hien tai thuoc nonSecurePath (nhung route ko can kiem tra) thi cho di tiep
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