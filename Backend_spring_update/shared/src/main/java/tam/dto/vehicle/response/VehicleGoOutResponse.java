package tam.dto.vehicle.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class VehicleGoOutResponse {
    String vehicleLicensePlate;
    String gate;
    Instant goOutTime;
}
