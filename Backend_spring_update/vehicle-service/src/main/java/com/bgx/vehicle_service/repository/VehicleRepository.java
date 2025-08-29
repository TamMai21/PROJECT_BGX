package com.bgx.vehicle_service.repository;

import com.bgx.vehicle_service.entity.Vehicle;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface VehicleRepository extends JpaRepository<Vehicle, String> {
    // Additional query methods can be defined here if needed
    Optional<Vehicle> findByLicensePlate(String licensePlate);
    void deleteByLicensePlate(String licensePlate);
    boolean existsByLicensePlate(String licensePlate);
}
