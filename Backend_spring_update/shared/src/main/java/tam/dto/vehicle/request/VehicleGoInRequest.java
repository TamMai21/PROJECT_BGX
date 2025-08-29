package tam.dto.vehicle.request;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class VehicleGoInRequest {
    String vehicleLicensePlate;
    String subscriptionBundle;      // goi dang ky
    String gate;
    Instant entryTime;
}
