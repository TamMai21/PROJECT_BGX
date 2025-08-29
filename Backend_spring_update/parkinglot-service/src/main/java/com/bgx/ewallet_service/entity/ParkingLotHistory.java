package com.bgx.ewallet_service.entity;

import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.FieldType;
import org.springframework.data.mongodb.core.mapping.MongoId;

import java.time.Instant;

@Document(collection = "parking_lot_history")
public class ParkingLotHistory {
    @MongoId(FieldType.OBJECT_ID)
    String id;
    String parkingLotId;
    String vehicleId;
    Instant timestamp;

    String action;  //in, out


}
