package com.bgx.identity.mapper;

import com.bgx.identity.dto.request.ProfileCreationRequest;
import com.bgx.identity.dto.request.UserCreationRequest;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ProfileMapper {
    ProfileCreationRequest toProfileCreationRequest(UserCreationRequest request);
}
