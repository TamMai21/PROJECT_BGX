const formatDate = (dateString) => {
    const date = new Date(dateString);

    const options = {
        weekday: 'long', // Thứ trong tuần
        year: 'numeric', // Năm
        month: 'long', // Tháng
        day: 'numeric', // Ngày
        hour: 'numeric', // Giờ
        minute: 'numeric', // Phút
        second: 'numeric', // Giây
        hour12: false // Định dạng 24h
    };

    return date.toLocaleString('vi-VN', options);
}

const formatNumberBalance = (number) => {
    // Kiểm tra phần thập phân có tồn tại hay không
    const isInteger = Number.isInteger(number);

    return number.toLocaleString('en-US', {
        minimumFractionDigits: isInteger ? 0 : 3,  // Nếu là số nguyên thì không hiển thị phần thập phân
        maximumFractionDigits: 3   // Tối đa 3 chữ số thập phân
    });
};

export { formatDate, formatNumberBalance }