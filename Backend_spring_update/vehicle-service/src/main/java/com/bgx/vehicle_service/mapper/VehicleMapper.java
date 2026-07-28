package com.bgx.vehicle_service.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.NullValuePropertyMappingStrategy;

import tam.dto.vehicle.request.VehicleCreationRequest;
import tam.dto.vehicle.request.VehicleGoInRequest;
import tam.dto.vehicle.response.VehicleGoOutResponse;
import tam.dto.vehicle.response.VehicleResponse;

@Mapper(componentModel = "spring", nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
public interface VehicleMapper {
    VehicleResponse toVehicleResponse(com.bgx.vehicle_service.entity.Vehicle vehicle);

    com.bgx.vehicle_service.entity.Vehicle toVehicle(VehicleCreationRequest request);

    void update(com.bgx.vehicle_service.entity.Vehicle vehicle, VehicleCreationRequest request);

    @Mapping(target = "goOutTime", expression = "java(java.time.Instant.now())")
    VehicleGoOutResponse toGoOutResponse(com.bgx.vehicle_service.entity.Vehicle entity);

    @Mapping(target = "entryTime", expression = "java(java.time.Instant.now())")
    @Mapping(target = "subscriptionBundle", ignore = true) // Nếu không cần map
    VehicleGoInRequest toGoInRequest(com.bgx.vehicle_service.entity.Vehicle entity);
}
