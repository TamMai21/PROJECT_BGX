package com.bgx.user_service.mapper;

import com.bgx.user_service.entity.UserProfile;
import com.bgx.user_service.dto.request.UpdateProfileRequest;
import org.mapstruct.Mapper;

import com.bgx.user_service.dto.request.ProfileCreationRequest;
import com.bgx.user_service.dto.response.UserProfileResponse;
import org.mapstruct.MappingTarget;

@Mapper(componentModel = "spring")
public interface UserProfileMapper {
    UserProfile toUserProfile(ProfileCreationRequest request);

    UserProfileResponse toUserProfileReponse(UserProfile entity);

    void update(@MappingTarget UserProfile entity, UpdateProfileRequest request);
}
