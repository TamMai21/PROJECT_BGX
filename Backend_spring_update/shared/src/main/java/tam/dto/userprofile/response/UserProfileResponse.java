package tam.dto.userprofile.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Builder
@Data
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class UserProfileResponse {
    String id;
    String userCode;
    String phoneNumber;
    String email;
    String firstName;
    String lastName;
    String address;
    String dateOfBirth;
    String gender;
    String description;
    String type;
}
