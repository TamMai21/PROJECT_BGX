package tam.exception.errorcode;

import lombok.Getter;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
@Getter
public enum ErrorCode {
    UNCATEGORIZED_EXCEPTION(9999, "Unexpected error", HttpStatus.INTERNAL_SERVER_ERROR),
    UNAUTHENTICATED(1001, "Unauthenticated", HttpStatus.UNAUTHORIZED),
    UNAUTHORIZED(1002, "You do not have permission", HttpStatus.FORBIDDEN),
    NOT_FOUND(1003, "Resource not found", HttpStatus.NOT_FOUND),
    // EWALLET
    EWALLET_EXISTED(2101, "Ewallet already linked to this user", HttpStatus.BAD_REQUEST),
    EWALLET_TRANSACTION_FAILED(2102, "Transaction failed", HttpStatus.BAD_REQUEST),
    EWALLET_IN_ACTIVE(2103, "Ewallet is inactive", HttpStatus.BAD_REQUEST),
    // USER ACCOUNT
    USER_NOT_EXISTED(3201, "User does not exist", HttpStatus.NOT_FOUND),
    // USER PROFILE
    USER_PROFILE_NOT_FOUND(3101, "User profile not found", HttpStatus.NOT_FOUND),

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
