package com.bgx.vehicle_service.entity;

import jakarta.persistence.*;

import org.springframework.data.neo4j.core.schema.GeneratedValue;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
public class Vehicle {
    @Id
    @GeneratedValue(generatorClass = org.springframework.data.neo4j.core.support.UUIDStringGenerator.class)
    String vehicleId;

    String ownerId;

    @Column(unique = true)
    String licensePlate;

    String description;
    String vehicleType;
}
