package tam.dto.vehicle.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class VehicleResponse {
    String ownerId;
    String licensePlate;
    String description;
    String vehicleType;
}
