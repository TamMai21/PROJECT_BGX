package com.bgx.vehicle_service.service.interf;

import tam.dto.vehicle.request.VehicleCreationRequest;
import tam.dto.vehicle.response.VehicleResponse;

import java.util.List;

public interface VehicleService {

    VehicleResponse createVehicle(VehicleCreationRequest request);

    List<VehicleResponse> getAllVehicles();

    VehicleResponse updateVehicle(String vehicleLicensePlate, VehicleCreationRequest request);

    boolean deleteVehicle(String vehicleLicensePlate);

    VehicleResponse getVehicleByLicensePlate(String vehicleLicensePlate);

    boolean handleVehicleGoIn(String vehicleLicensePlate);
}
