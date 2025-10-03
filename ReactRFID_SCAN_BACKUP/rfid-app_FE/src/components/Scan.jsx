import React, { useEffect, useRef, useState } from 'react';
import defaultImage from '../assets/img/default_image.jpg'
import { Card, ListGroup } from "react-bootstrap";
import axios from '../customize/axios';
import { handleCheckInfoWhenOut, handleSaveInfoWhenIn, recognizePlate } from '../services/api';
import { base64ToBlob } from '../util/convertImgFile';

const Scan = () => {
    const frontCameraRefs = [useRef(null)];
    const backCameraRefs = [useRef(null)];
    const frontImages = useRef([]);
    const backImages = useRef([]);

    const [devices, setDevices] = useState([]);
    const [selectedDeviceId1, setSelectedDeviceId1] = useState('');
    const [selectedDeviceId2, setSelectedDeviceId2] = useState('');

    const [capturedImages, setCapturedImages] = useState([]);

    useEffect(() => {
        async function getDevices() {
            try {
                // Xin quyền truy cập camera trước
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: true,
                    audio: true
                });

                // Dừng stream ngay sau khi có quyền
                stream.getTracks().forEach(track => track.stop());

                // Đợi một chút để browser cập nhật danh sách devices
                await new Promise(resolve => setTimeout(resolve, 100));

                const allDevices = await navigator.mediaDevices.enumerateDevices();
                // console.log('allDevices: ', allDevices);

                const videoDevices = allDevices.filter(
                    (device) => device.kind === "videoinput" && device.deviceId && device.deviceId !== ""
                );

                // console.log('videoDevices found:', videoDevices.length, videoDevices);
                setDevices(videoDevices);

                if (videoDevices.length > 0) {
                    // An toàn hơn: kiểm tra từng device trước khi gán
                    setSelectedDeviceId1(videoDevices[0]?.deviceId || "");

                    // Nếu có >= 2 camera thì dùng camera thứ 2, không thì dùng camera đầu
                    if (videoDevices.length > 1) {
                        setSelectedDeviceId2(videoDevices[1]?.deviceId || "");
                    } else {
                        setSelectedDeviceId2(videoDevices[0]?.deviceId || "");
                    }
                }
            } catch (err) {
                console.error("Lỗi khi liệt kê thiết bị:", err);
            }
        }
        getDevices();
    }, []);
    const setupStream = async (deviceId, refs) => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { deviceId: { exact: deviceId } }
            });
            refs.forEach(ref => {
                if (ref.current) ref.current.srcObject = stream;
            });
        } catch (err) {
            console.error("Lỗi khi truy cập camera:", err);
        }
    };

    useEffect(() => {
        if (selectedDeviceId1) setupStream(selectedDeviceId1, frontCameraRefs);
    }, [selectedDeviceId1]);

    useEffect(() => {
        if (selectedDeviceId2) setupStream(selectedDeviceId2, backCameraRefs);
    }, [selectedDeviceId2]);

    const handleCapture = (cardData) => {
        const captured = [];
        // console.log('data card in handlecaptures: ', cardData);

        [...frontCameraRefs, ...backCameraRefs].forEach((ref, index) => {
            if (ref.current) {
                const canvas = document.createElement('canvas');
                canvas.width = ref.current.videoWidth;
                canvas.height = ref.current.videoHeight;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(ref.current, 0, 0, canvas.width, canvas.height);
                const imgData = canvas.toDataURL('image/png');

                const timestamp = new Date().toLocaleString();

                if (index < frontCameraRefs.length) {
                    frontImages.current[index].src = imgData;
                    captured.push({
                        [`camFront${index + 1}`]: imgData,
                        timestamp
                    });
                } else {
                    const backIndex = index - frontCameraRefs.length;
                    backImages.current[backIndex].src = imgData;
                    captured.push({
                        [`camBack${backIndex + 1}`]: imgData,
                        timestamp
                    });
                }
            }
        });

        console.log("Ảnh đã chụp:", captured);
        setCapturedImages(captured)
        setCardData(cardData)
    };

    //RFID
    const [uid, setUid] = useState("");
    const [mode, setMode] = useState("");
    const [logs, setLogs] = useState([]);

    const [cardData, setCardData] = useState({});

    useEffect(() => {
        const ws = new WebSocket("ws://localhost:8384");

        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            setUid(data.uid);
            setMode(data.mode);
            setLogs((prevLogs) => [...prevLogs, data]);
            console.log('data from card received: ', data);

            // setCardData(data);
            handleCapture(data)
            // handleSaveData()
        };

        ws.onclose = () => console.log("WebSocket disconnected");
        ws.onerror = (error) => console.log("WebSocket error:", error);

        return () => ws.close();
    }, []);

    // thay đổi thẻ và ảnh dc chụp thì gửi đi
    useEffect(() => {

        // console.log('useEFFECT2: ', cardData, capturedImages);
        if (cardData && capturedImages.length > 0) {
            // console.log('useEFFECT2: ', cardData, capturedImages);
            handleSaveData();
        }
    }, [cardData, capturedImages]);


    const handleSaveData = async () => {
        console.log('begin handleSaveData: ', cardData, '. imagecaptured: ', capturedImages);

        if (cardData?.mode === "IN" || cardData?.mode === "OUT") {
            let formData = new FormData();
            formData.append("cardData", JSON.stringify(cardData));
            formData.append("imageFront", base64ToBlob(capturedImages[0].camFront1));
            formData.append("imageBack", base64ToBlob(capturedImages[1].camBack1));
            // let dataSend = { cardData, capturedImages }
            console.log('run handleSaveData');

            // let response = cardData.mode === "IN" ?
            //     await handleSaveInfoWhenIn(dataSend)
            //     :
            //     await handleCheckInfoWhenOut(dataSend)

            let response = await recognizePlate(formData);

            console.log(`mode: ${cardData?.mode}. res: `, response);
            if (cardData?.mode === "IN" && +response?.EC === 1) {
                alert('Xe vào thành công')
            } else if (cardData?.mode === "OUT" && +response?.EC === 1) {
                alert('Xe ra thành công')
            } else {
                alert('Thẻ không hợp lệ')
            }

        } else {            //TEST bằng cách bấm
            // alert("Thẻ không hợp lệ.");
            // console.log('thẻ không hợp lệ');
            // return;

            // Chuẩn bị dữ liệu gửi lên server
            if (capturedImages.length >= 2) {
                let formData = new FormData();
                // formData.append("cardData", JSON.stringify(cardData));
                formData.append("imageFront", capturedImages[0].camFront1);
                formData.append("imageBack", capturedImages[1].camBack1);
                console.log('formData before call api: ', formData);

                try {
                    let result = await recognizePlate(formData); // Gửi file lên server
                    console.log("Kết quả nhận diện biển số (môi trường test):", result);
                } catch (error) {
                    console.error("Lỗi khi gửi dữ liệu nhận diện biển số:", error);
                }
            } else {
                console.warn("Không đủ ảnh trong mảng capturedImages để xử lý!");
            }

            return;
        }
    }

    const handleDeleteData = () => {
        setCardData({})
        setCapturedImages([])
    }

    //ấn ESC clear data
    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                handleDeleteData();
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, []);


    //END RFID

    return (
        <div className="min-h-screen bg-gray-100 flex flex-col">
            <div className="bg-blue-300 w-full h-10">
                <div className="text-white text-sm ml-2 pt-2">Frame 1</div>
            </div>

            {/* {cardData ?
                (<>
                    {JSON.stringify(cardData)}
                </>)
                :
                (<>
                    NO DATAA
                </>)
            } */}

            <div className="p-4 bg-gray">
                <div className="grid grid-cols-2 gap-4">
                    {/* FRONT CAMERAS */}
                    {frontCameraRefs.map((ref, index) => (
                        <div key={`front-${index}`} className="text-center">
                            <p className="text-black font-medium">CAMERA TRƯỚC {index + 1}</p>
                            <div className="d-flex justify-content-between">
                                <video
                                    ref={ref}
                                    autoPlay
                                    muted
                                    playsInline
                                    className="bg-gray-300 mx-auto"
                                    style={{ width: "40%", height: "40%" }}
                                />
                                <img ref={el => frontImages.current[index] = el} src={defaultImage} style={{ width: "40%", height: "40%" }} className="mx-auto mt-2" />
                            </div>
                        </div>
                    ))}

                    {/* BACK CAMERAS */}
                    {backCameraRefs.map((ref, index) => (
                        <div key={`back-${index}`} className="text-center">
                            <p className="text-black font-medium">CAMERA SAU {index + 1}</p>
                            <div className="d-flex justify-content-between">
                                <video
                                    ref={ref}
                                    autoPlay
                                    muted
                                    playsInline
                                    className="bg-gray-300 mx-auto"
                                    style={{ width: "40%", height: "40%" }}
                                />
                                <img ref={el => backImages.current[index] = el} src={defaultImage} style={{ width: "40%", height: "40%" }} className="mx-auto mt-2" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="h-16 bg-gray-200 w-full flex justify-around items-center px-4">
                <div className="flex items-center space-x-2 w-50">
                    <label className="font-medium text-black" style={{ marginRight: "15%", width: "20%" }}>Camera trước:</label>
                    <select
                        value={selectedDeviceId1}
                        onChange={(e) => setSelectedDeviceId1(e.target.value)}
                        className="p-2 border border-gray-300 rounded"
                    >
                        {devices.map((device, index) => (
                            <option key={`device1-${device.deviceId}`} value={device.deviceId}>
                                {device.label || `Camera ${index + 1}`}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center space-x-2 w-50">
                    <label className="font-medium text-black" style={{ marginRight: "15%", width: "20%" }}>Camera sau:</label>
                    <select
                        value={selectedDeviceId2}
                        onChange={(e) => setSelectedDeviceId2(e.target.value)}
                        className="p-2 border border-gray-300 rounded"
                    >
                        {devices.map((device, index) => (
                            <option key={`device2-${device.deviceId}`} value={device.deviceId}>
                                {device.label || `Camera ${index + 1}`}
                            </option>
                        ))}
                    </select>
                </div>

                <button
                    onClick={handleCapture}
                    className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
                >
                    CHỤP
                </button>
            </div>
            <Card>
                <Card.Header>RFID Reader</Card.Header>
                <Card.Body>
                    <Card.Text>
                        <strong>Current UID:</strong> {uid || "No UID Read"}
                    </Card.Text>
                    <Card.Text>
                        <strong>Mode:</strong> {mode || "Unknown"}
                    </Card.Text>
                </Card.Body>
                <ListGroup variant="flush">
                    <ListGroup.Item>
                        <strong>Logs:</strong>
                    </ListGroup.Item>
                    {logs.map((log, index) => (
                        <ListGroup.Item key={index}>
                            UID: {log.uid}, Mode: {log.mode}
                        </ListGroup.Item>
                    ))}
                </ListGroup>
            </Card>
        </div>
    );
};

export default Scan;
