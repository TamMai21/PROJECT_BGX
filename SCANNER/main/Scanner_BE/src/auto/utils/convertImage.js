function blobToImageUrl(blob) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(blob);
        resolve(url);
    });
}


const convertLicensePlateFormat = (rawPlate) => {
    if (!rawPlate) return '';

    return String(rawPlate)
        .replace(/[^a-zA-Z0-9]/g, '')  // Loại bỏ toàn bộ dấu cách, gạch ngang, dấu chấm, xuống dòng
        .toLowerCase();
};

module.exports = {
    blobToImageUrl,
    convertLicensePlateFormat
};