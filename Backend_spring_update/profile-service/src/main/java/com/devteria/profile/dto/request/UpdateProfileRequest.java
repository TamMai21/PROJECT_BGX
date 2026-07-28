package com.devteria.profile.dto.request;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class UpdateProfileRequest {
    String phoneNumber;
    String email;
    String address;
    String description;
    String type;
    String avatarId;
}
