package tam.dto.ewallet.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.Instant;
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class HistoryTransactionResponse {
    String transactionId; // Unique identifier for the transaction
    Double originalAmount;
    Double amount; // Amount of the transaction
    String target;
    String description; // Description of the transaction
    Instant createdAt; // Timestamp of when the transaction was created
}
