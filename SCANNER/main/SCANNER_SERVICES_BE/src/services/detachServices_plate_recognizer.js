const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const { recognizePlateExecutor, handleSaveData, recognizeFaceExecutor } = require("../services/executor/executorServices");
const redis = require('../config/connecRedis');
const { trainFaceFromLocalImage, compareAndRemoveSimilarFace } = require('./executor/recognizeFaceServices');
const { time } = require('console');
const { type } = require('os');



const recognizePlate = async (req, res) => {
    try {
        // console.log('TOken from heaDEr: ', req.headers.authorization);

        let responseSaveFaceImage = {}  //kết quả lưu khuôn mặt (VÀO)
        let responseRecognizeFace = {}  //kết quả nhận diện     (RA)

        // Cách 1: Lấy IP từ request
        const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;

        // Cách 2: Lấy từ body nếu có clientId
        // const clientId = req.body.clientId || 'default';

        const key = `rfid:${clientIp}`;
        const cardData = req.body.cardData ? JSON.parse(req.body.cardData) : null;
        const rfidData = cardData ? JSON.stringify(cardData) : await redis.get(key);

        if (!rfidData) {
            return res.status(400).json({
                EM: 'Không tìm thấy dữ liệu RFID gần nhất từ client.',
                EC: -1,
                DT: []
            });
        }

        const { uid, mode } = JSON.parse(rfidData);

        // Chuẩn bị dữ liệu từ request
        const data = {
            uid, mode,
            frontImagePath: req.files['imageFront'] ? req.files['imageFront'][0].path : null,
            backImagePath: req.files['imageBack'] ? req.files['imageBack'][0].path : null
        };
        // console.log('images: ', data);

        // Gọi hàm xử lý logic chính
        // console.log('data 1: ', data);

        let response = await recognizePlateExecutor(data);
        let dataDetached = response?.DT?.results || [];
        console.log('response after detach: ', dataDetached, '.\n Response: ', response);

        // userInfo
        let userInfo = null;
        try {
            const resUser = await axios.post('http://localhost:1014/api/user/infomation', {
                userCode: data?.uid
            }, {
                headers: {
                    Origin: 'http://localhost:8385',
                    'Content-Type': 'application/json',
                    Authorization: req.headers.authorization
                }
            });
            userInfo = resUser?.data?.DT;
        } catch (err) {
            console.log('Chưa lấy được thông tin người dùng từ Server 1014:', err.message);
        }

        /// luu vao redis
        const resultKey = `result:${uid}`;
        const resultData = {
            uid,
            mode,
            frontImagePath: data.frontImagePath,
            backImagePath: data.backImagePath,
            timestamp: new Date().toISOString(),
            data: dataDetached
        };

        const existingResult = await redis.get(resultKey);
        console.log('redis result tìm: ', existingResult);

        // data tra ve cho FE de load len UI
        const dataVehicleAndPeople = {
            vehicleInfo: dataDetached,
            userInfo: userInfo || "Khách vãng lai",
            timeIn: null,
            timeOut: null
        }

        // IN
        if (data?.mode === "IN") {          // VÀO
            if (!existingResult) {   // xe VÀO Nếu chưa tồn tại mới lưu ( xe VÀO )
                console.log('data mới');
                // đẩy ảnh để ghi nhớ khuôn mặt
                try {
                    if (data.frontImagePath) {
                        responseSaveFaceImage = await trainFaceFromLocalImage(data.frontImagePath);
                    }
                } catch (err) {
                    console.log('Bỏ qua lưu khuôn mặt AWS:', err.message);
                    responseSaveFaceImage = { success: false, EC: 1, message: err.message };
                }

                await redis.set(resultKey, JSON.stringify(resultData), 'EX', 300);

                // goi su kien tru tien o day
                try {
                    await axios.post('http://localhost:1014/api/user/deductEwallet', {
                        userCode: data?.uid,
                        amount: 4000
                    }, {
                        headers: {
                            Origin: 'http://localhost:8385',
                            'Content-Type': 'application/json',
                            Authorization: req.headers.authorization
                        }
                    });
                } catch (err) {
                    console.log('Chưa trừ tiền ví điện tử:', err.message);
                }

                dataVehicleAndPeople.timeIn = response?.DT?.rawResponse?.timestamp || new Date().toISOString();
                dataVehicleAndPeople.type = 'IN';
                dataVehicleAndPeople.stationId = req.body.stationCode;

                try {
                    await axios.post('http://localhost:1014/api/parking-lot/change-slot', {
                        parkingLotId: dataVehicleAndPeople.stationId,
                        type: 'IN'
                    }, {
                        headers: {
                            Origin: 'http://localhost:8385',
                            'Content-Type': 'application/json',
                            Authorization: req.headers.authorization
                        }
                    });
                } catch (err) {
                    console.log('Chưa cập nhật slot bãi xe:', err.message);
                }

                // KHÁCH VÃNG LAI
                if (responseDeduct.status !== 200) {
                    return res.status(200).json({
                        EM: "KHÁCH VÃNG LAI",
                        EC: 1,
                        DT: {

                        }
                    });
                }
                console.log('log before save history: ', dataVehicleAndPeople);

                // LƯU LỊCH SỬ VÀO
                const responseSaveHistory = await axios.post('http://localhost:1014/api/employee/handleSaveInOutHistory/', {
                    userData: dataVehicleAndPeople
                }, {
                    headers: {
                        Origin: 'http://localhost:8385',
                        'Content-Type': 'application/json',
                        Authorization: req.headers.authorization
                    }
                });

            } else {
                return res.status(200).json({
                    EM: "Đã tồn tại db trong redis trong trường hợp mode IN",
                    EC: -1,
                    DT: {

                    }
                });
            }

        } else if (data?.mode === "OUT") {  // RA
            console.log('chạy vào OUT');
            if (existingResult !== null) {
                // xe RA
                const parsedData = JSON.parse(existingResult);

                //test nhan dien mat
                responseRecognizeFace = await compareAndRemoveSimilarFace(data.frontImagePath)
                if (+responseRecognizeFace.EC !== 1) {
                    return res.status(200).json({
                        EM: responseRecognizeFace.message,
                        EC: responseRecognizeFace.EC,
                        DT: {

                        }
                    });
                }
                console.log('is responseRecognizeFace success: ', responseRecognizeFace);

                //endtest

                console.log('data already exist:', parsedData);

                const existedPlate = parsedData.data[0].plate
                let detachedPlate = dataDetached[0].plate

                console.log('biển đã có trong db: ', existedPlate, '. biển mới quét: ', detachedPlate);

                // lay lich su vao tu db



                dataVehicleAndPeople.timeOut = response?.DT?.rawResponse?.timestamp || null
                dataVehicleAndPeople.type = 'OUT'
                dataVehicleAndPeople.stationId = req.body.stationCode

                if (existedPlate === detachedPlate) {   //khớp biển
                    // sau nay co the co them nhan dien khuon mat o trong day
                    let dataFace = {
                        faceBeforeURL: parsedData.frontImagePath,
                        faceNowURL: response?.DT?.frontImagePath
                    }
                    // let responseRecognizeFace = recognizeFaceExecutor(dataFace)
                    // xóa db trong redis vì đã ra
                    await redis.del(resultKey);
                    try {
                        await axios.post('http://localhost:1014/api/employee/handleSaveInOutHistory/', {
                            userData: dataVehicleAndPeople
                        }, {
                            headers: {
                                Origin: 'http://localhost:8385',
                                'Content-Type': 'application/json',
                                Authorization: req.headers.authorization
                            }
                        });
                    } catch (err) {
                        console.log('Chưa lưu lịch sử xe ra (Server 1014):', err.message);
                    }

                    try {
                        await axios.post('http://localhost:1014/api/parking-lot/change-slot', {
                            parkingLotId: dataVehicleAndPeople.stationId,
                            type: 'OUT'
                        }, {
                            headers: {
                                Origin: 'http://localhost:8385',
                                'Content-Type': 'application/json',
                                Authorization: req.headers.authorization
                            }
                        });
                    } catch (err) {
                        console.log('Chưa giảm slot bãi xe (Server 1014):', err.message);
                    }

                    return res.status(200).json({
                        EM: "Cho phép xe ra!",
                        EC: 1,
                        DT: {
                            existedPlate,
                            detachedPlate,
                        }
                    });
                } else {    //ko khớp biển
                    return res.status(200).json({
                        EM: "Biển số không khớp!",
                        EC: -1,
                        DT: {
                            existedPlate,
                            detachedPlate
                        }
                    });
                }

            } else {
                console.log('run Không tìm thấy dữ liệu thẻ đối với xe đang ra!');
                return res.status(200).json({
                    EM: "Không tìm thấy dữ liệu thẻ đối với xe đang ra!",
                    EC: -1,
                    DT: {

                    }
                });
            }
        } else {
            console.log('UNKNOW MODE');
            return res.status(500).json({
                EM: "Internal server error!",
                EC: -1,
                DT: {

                }
            });
        }


        if (response && +response.EC === 1) {
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: {
                    ...response.DT,
                    uid,
                    mode,
                    isSavingFaceSuccess: responseSaveFaceImage?.success || null,// có lưu ảnh khuôn mặt thành công ko (dành cho trg hợp vào)
                    isTheSamePerson: responseRecognizeFace?.success || null,     // có nhận diện là cùng 1 người ko (dành cho trường hợp ra),
                    dataUser: dataVehicleAndPeople,
                }
            });
        } else {
            return res.status(200).json({
                EM: response?.EM || "Không thể nhận diện biển số!",
                EC: response?.EC || -1,
                DT: {
                    ...response?.DT,
                    uid,
                    mode,
                    isSavingFaceSuccess: responseSaveFaceImage?.success || null,
                    isTheSamePerson: responseRecognizeFace?.success || null
                }
            });
        }
    } catch (error) {
        console.log('Error at recognizePlate in controller: ', error);
        return res.status(500).json({
            EM: 'Error at recognizePlate',
            EC: -1,
            DT: []
        });
    }
};

module.exports = { recognizePlate };
