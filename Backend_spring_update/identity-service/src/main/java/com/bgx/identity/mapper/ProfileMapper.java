package com.bgx.identity.mapper;

import org.mapstruct.Mapper;

import com.bgx.identity.dto.request.ProfileCreationRequest;
import com.bgx.identity.dto.request.UserCreationRequest;

@Mapper(componentModel = "spring")
public interface ProfileMapper {
    ProfileCreationRequest toProfileCreationRequest(UserCreationRequest request);
}
