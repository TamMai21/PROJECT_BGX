package com.bgx.user_service.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;

import com.bgx.user_service.dto.request.ProfileCreationRequest;
import com.bgx.user_service.dto.request.UpdateProfileRequest;
import com.bgx.user_service.dto.response.UserProfileResponse;
import com.bgx.user_service.entity.UserProfile;

@Mapper(componentModel = "spring")
public interface UserProfileMapper {
    UserProfile toUserProfile(ProfileCreationRequest request);

    UserProfileResponse toUserProfileReponse(UserProfile entity);

    void update(@MappingTarget UserProfile entity, UpdateProfileRequest request);
}
