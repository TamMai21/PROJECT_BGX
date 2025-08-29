package com.bgx.identity.mapper;

import com.bgx.identity.dto.request.PermissionRequest;
import org.mapstruct.Mapper;

import com.bgx.identity.dto.response.PermissionResponse;
import com.bgx.identity.entity.Permission;

@Mapper(componentModel = "spring")
public interface PermissionMapper {
    Permission toPermission(PermissionRequest request);

    PermissionResponse toPermissionResponse(Permission permission);
}
