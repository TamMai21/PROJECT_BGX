const { exec } = require('child_process');
const path = require('path');

/**
 * Nhận diện biển số xe từ hình ảnh
 * @param {string} imagePath - Đường dẫn đến file hình ảnh
 * @returns {Promise<object>} - Kết quả nhận diện
 */
function recognizePlateFromImage(imagePath) {
    return new Promise((resolve, reject) => {
        // Đường dẫn đến file alpr.exe
        const alprPath = 'D:\\Project - BaiXe_nodejs\\PRJ_BGX_MAIN\\PRJ_baixe_f1\\ReactRFID_SCAN\\openalpr_64\\alpr.exe';

        // Thêm cờ -j để nhận kết quả dạng JSON
        const command = `"${alprPath}" "${imagePath}" -j`;

        exec(command, (error, stdout, stderr) => {
            if (error) {
                console.error(`Error executing OpenALPR: ${error.message}`);
                reject(error);
                return;
            }

            if (stderr && stderr.trim() !== '') {
                console.warn(`OpenALPR stderr: ${stderr}`);
            }

            try {
                const result = JSON.parse(stdout);
                resolve(result);
            } catch (e) {
                console.error(`Error parsing OpenALPR output: ${e.message}`);
                console.error(`Raw output: ${stdout}`);
                reject(e);
            }
        });
    });
}

module.exports = {
    recognizePlateFromImage
};