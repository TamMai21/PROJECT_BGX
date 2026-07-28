package com.bgx.vehicle_service.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

import lombok.Getter;

@Getter
public enum ErrorCode {
    UNCATEGORIZED_EXCEPTION(9999, "Lỗi không xác định", HttpStatus.INTERNAL_SERVER_ERROR),
    INVALID_KEY(1001, "Thông tin không hợp lệ", HttpStatus.BAD_REQUEST),
    RESOURCES_EXISTED(1002, "Thông tin đã tồn tại", HttpStatus.BAD_REQUEST),
    INVALID_INPUT(1003, "Invalid Input", HttpStatus.BAD_REQUEST),
    //    INVALID_PASSWORD(1004, "Password must be at least {min} characters", HttpStatus.BAD_REQUEST),
    VEHICLE_NOT_EXISTED(1004, "Phương tiện không tồn tại", HttpStatus.NOT_FOUND),
    UNAUTHENTICATED(1005, "Người dùng không được nhận dạng", HttpStatus.UNAUTHORIZED),
    UNAUTHORIZED(1006, "Bạn không có quền truy cập", HttpStatus.FORBIDDEN),
//    INVALID_DOB(1008, "Your age must be at least {min}", HttpStatus.BAD_REQUEST),
;

    ErrorCode(int code, String message, HttpStatusCode statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }

    private final int code;
    private final String message;
    private final HttpStatusCode statusCode;
}
