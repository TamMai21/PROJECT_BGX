package com.devteria.profile.dto.request;

import java.time.LocalDate;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProfileCreationRequest {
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
