package com.bgx.vehicle_service.service.interf;

import java.util.List;

import tam.dto.vehicle.request.VehicleCreationRequest;
import tam.dto.vehicle.response.VehicleResponse;

public interface VehicleService {

    VehicleResponse createVehicle(VehicleCreationRequest request);

    List<VehicleResponse> getAllVehicles();

    VehicleResponse updateVehicle(String vehicleLicensePlate, VehicleCreationRequest request);

    boolean deleteVehicle(String vehicleLicensePlate);

    VehicleResponse getVehicleByLicensePlate(String vehicleLicensePlate);

    boolean handleVehicleGoIn(String vehicleLicensePlate);
}
