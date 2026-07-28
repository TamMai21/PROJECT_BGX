package com.bgx.vehicle_service.service.implementation;

import java.util.List;

import org.springframework.stereotype.Service;

import com.bgx.vehicle_service.entity.Vehicle;
import com.bgx.vehicle_service.exception.AppException;
import com.bgx.vehicle_service.exception.ErrorCode;
import com.bgx.vehicle_service.mapper.VehicleMapper;
import com.bgx.vehicle_service.repository.VehicleRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import tam.dto.vehicle.request.VehicleCreationRequest;
import tam.dto.vehicle.response.VehicleResponse;

@Service("tam")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class VehicleServiceImplementation implements com.bgx.vehicle_service.service.interf.VehicleService {
    VehicleRepository vehicleRepository;
    VehicleMapper vehicleMapper;

    @Override
    public VehicleResponse createVehicle(tam.dto.vehicle.request.VehicleCreationRequest request) {
        Vehicle vehicle = vehicleMapper.toVehicle(request);
        return vehicleMapper.toVehicleResponse(vehicleRepository.save(vehicle));
    }

    @Override
    public List<VehicleResponse> getAllVehicles() {
        return vehicleRepository.findAll().stream()
                .map(vehicleMapper::toVehicleResponse)
                .toList();
    }

    @Override
    public VehicleResponse updateVehicle(String vehicleLicensePlate, VehicleCreationRequest request) {
        //        Vehicle vehicle = vehicleMapper.toVehicle(request);
        Vehicle vehicle = vehicleRepository
                .findByLicensePlate(vehicleLicensePlate)
                .orElseThrow(() -> new AppException(ErrorCode.VEHICLE_NOT_EXISTED));
        vehicleMapper.update(vehicle, request);
        return vehicleMapper.toVehicleResponse(vehicleRepository.save(vehicle));
    }

    @Override
    public boolean deleteVehicle(String vehicleLicensePlate) {
        vehicleRepository.deleteByLicensePlate(vehicleLicensePlate);
        return !vehicleRepository.existsByLicensePlate(vehicleLicensePlate);
    }

    @Override
    public VehicleResponse getVehicleByLicensePlate(String vehicleLicensePlate) {
        return vehicleMapper.toVehicleResponse(vehicleRepository
                .findByLicensePlate(vehicleLicensePlate)
                .orElseThrow(() -> new AppException(ErrorCode.VEHICLE_NOT_EXISTED)));
    }

    @Override
    public boolean handleVehicleGoIn(String vehicleLicensePlate) {
        // thuc hien hanh dong tru tien

        return false;
    }
}
