package tam.dto.ewallet.request;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class EwalletCreationRequest {
    String userId;
    String securityCode;
    String password;

}
