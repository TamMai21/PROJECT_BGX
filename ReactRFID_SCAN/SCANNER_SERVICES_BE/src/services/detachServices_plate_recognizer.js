const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const { recognizePlateExecutor, handleSaveData, recognizeFaceExecutor } = require("../services/executor/executorServices");
const redis = require('../config/connecRedis');
const { trainFaceFromLocalImage, compareAndRemoveSimilarFace } = require('./executor/recognizeFaceServices');



const recognizePlate = async (req, res) => {
    try {

        let responseSaveFaceImage = {}  //kết quả lưu khuôn mặt (VÀO)
        let responseRecognizeFace = {}  //kết quả nhận diện     (RA)

        // Cách 1: Lấy IP từ request
        const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;

        // Cách 2: Lấy từ body nếu có clientId
        // const clientId = req.body.clientId || 'default';

        const key = `rfid:${clientIp}`;
        const rfidData = await redis.get(key);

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
        console.log('images: ', data);

        // Gọi hàm xử lý logic chính
        let response = await recognizePlateExecutor(data);
        let dataDetached = response?.DT?.results
        console.log('response after detach: ', dataDetached);

        // if (response.EC === -1) {
        //     return res.status(400).json({
        //         EM: response.EM,
        //         EC: response.EC,
        //         DT: {
        //             ...response.DT,
        //             uid,
        //             mode
        //         }
        //     });
        // }



        /// luu vao redis
        const resultKey = `result:${uid}`;
        const resultData = {    // data chuan bi de luu neu chua ton tai bien so trong reids
            uid,
            mode,
            frontImagePath: data.frontImagePath,
            backImagePath: data.backImagePath,
            timestamp: new Date().toISOString(),
            data: dataDetached
        };

        // console.log('resultData: ', resultData);


        const existingResult = await redis.get(resultKey);
        if (existingResult) {
            // xe RA
            const parsedData = JSON.parse(existingResult);

            //test nhan dien mat
            responseRecognizeFace = await compareAndRemoveSimilarFace(data.frontImagePath)
            if (+responseRecognizeFace.EC !== 1) {
                return res.status(400).json({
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


            if (existedPlate === detachedPlate) {   //khớp biển
                // sau nay co the co them nhan dien khuon mat o trong day
                let dataFace = {
                    faceBeforeURL: parsedData.frontImagePath,
                    faceNowURL: response?.DT?.frontImagePath
                }
                let responseRecognizeFace = recognizeFaceExecutor(dataFace)
                //
                await redis.del(resultKey);
                return res.status(200).json({
                    EM: "Cho phép xe ra!",
                    EC: 1,
                    DT: {
                        existedPlate,
                        detachedPlate,
                    }
                });
            } else {    //ko khớp biển
                return res.status(400).json({
                    EM: "Biển số không khớp!",
                    EC: -1,
                    DT: {
                        existedPlate,
                        detachedPlate
                    }
                });
            }

        } else {
            // xe VÀO Nếu chưa tồn tại mới lưu ( xe VÀO )
            console.log('data mới');
            await redis.set(resultKey, JSON.stringify(resultData), 'EX', 300);
            // đẩy ảnh để ghi nhớ khuôn mặt
            responseSaveFaceImage = await trainFaceFromLocalImage(data.frontImagePath)
            console.log('is responseSaveFaceImage success? : ', responseSaveFaceImage.success);

            if (responseSaveFaceImage.EC !== 1) {
                return res.status(400).json({
                    EM: responseSaveFaceImage.message,
                    EC: -1,
                    DT: {

                    }
                });
            }
            // console.log('responseSaveFaceImage: ', responseSaveFaceImage);

            // goi su kien tru tien o day

            //
        }

        /// Xóa dữ liệu RFID tạm thời (key theo IP client)
        await redis.del(key);

        /// 

        if (response && +response.EC === 1) {
            return res.status(200).json({
                EM: response.EM,
                EC: response.EC,
                DT: {
                    ...response.DT,
                    uid,
                    mode,
                    isSavingFaceSuccess: responseSaveFaceImage?.success || null,// có lưu ảnh khuôn mặt thành công ko (dành cho trg hợp vào)
                    isTheSamePerson: responseRecognizeFace?.success || null     // có nhận diện là cùng 1 người ko (dành cho trường hợp ra)
                }
            });
        } else {
            return res.status(400).json({
                EM: response.EM,
                EC: response.EC,
                DT: {
                    ...response.DT,
                    uid,
                    mode,
                    isSavingFaceSuccess: responseSaveFaceImage?.success || null,// có lưu ảnh khuôn mặt thành công ko (dành cho trg hợp vào)
                    isTheSamePerson: responseRecognizeFace?.success || null     // có nhận diện là cùng 1 người ko (dành cho trường hợp ra)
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