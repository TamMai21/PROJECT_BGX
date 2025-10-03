package com.bgx.vehicle_service.controller;

import com.bgx.vehicle_service.dto.ApiResponse;
import tam.dto.vehicle.request.VehicleCreationRequest;
import tam.dto.vehicle.response.VehicleResponse;
import com.bgx.vehicle_service.service.interf.VehicleService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class InternalVehicleController {
    @Qualifier("tam")
    VehicleService vehicleService;
    @PostMapping("/internal/create")
    public ApiResponse<VehicleResponse> createVehicle(@RequestBody VehicleCreationRequest request) {
        return ApiResponse.<VehicleResponse>builder()
                .result(vehicleService.createVehicle(request))
                .build();
    }

    @GetMapping("/internal/")
//    @PreAuthorize("hasAuthority('VEHICLE_READ')")
    public ApiResponse<List<VehicleResponse>> getAllVehicle() {
        return ApiResponse.<List<VehicleResponse>>builder()
                .result(vehicleService.getAllVehicles())
                .build();
    }

    @GetMapping("/internal/{vehicleLicensePlate}")
    public ApiResponse<VehicleResponse> getVehicleByLicensePlate(@PathVariable String vehicleLicensePlate) {
        return ApiResponse.<VehicleResponse>builder()
                .result(vehicleService.getVehicleByLicensePlate(vehicleLicensePlate))
                .build();
    }

    @GetMapping("/internal/getIn/{vehicleLicensePlate}")
    public ApiResponse<Boolean> vehicleGoIn(@PathVariable String vehicleLicensePlate) {
        return ApiResponse.<Boolean>builder()
                .result(vehicleService.handleVehicleGoIn(vehicleLicensePlate))
                .build();
    }

    @PutMapping("/internal/update/{vehicleLicensePlate}")
    public ApiResponse<VehicleResponse> updateVehicle(
            @PathVariable String vehicleLicensePlate,
            @RequestBody VehicleCreationRequest request) {
        return ApiResponse.<VehicleResponse>builder()
                .result(vehicleService.updateVehicle(vehicleLicensePlate, request))
                .build();
    }

    @DeleteMapping("/internal/delete/{vehicleLicensePlate}")
    public ApiResponse<Boolean> deleteVehicle(@PathVariable String vehicleLicensePlate) {
        return ApiResponse.<Boolean>builder()
                .result(vehicleService.deleteVehicle(vehicleLicensePlate))
                .build();
    }


}
