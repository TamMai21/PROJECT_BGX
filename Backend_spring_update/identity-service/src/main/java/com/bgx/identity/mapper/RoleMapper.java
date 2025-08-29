package com.bgx.identity.mapper;

import com.bgx.identity.dto.request.RoleRequest;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.bgx.identity.dto.response.RoleResponse;
import com.bgx.identity.entity.Role;

@Mapper(componentModel = "spring")
public interface RoleMapper {
    @Mapping(target = "permissions", ignore = true)
    Role toRole(RoleRequest request);

    RoleResponse toRoleResponse(Role role);
}
