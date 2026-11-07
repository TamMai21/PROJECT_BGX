function blobToImageUrl(blob) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(blob);
        resolve(url);
    });
}


const convertLicensePlateFormat = (rawPlate) => {
    if (!rawPlate) return '';

    return rawPlate
        .replace(/-/g, '')  // Bỏ gạch ngang
        .toLowerCase();     // Chuyển thành chữ thường
};

module.exports = {
    blobToImageUrl,
    convertLicensePlateFormat
};