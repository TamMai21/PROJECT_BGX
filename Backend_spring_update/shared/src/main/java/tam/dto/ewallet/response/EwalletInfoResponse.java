package tam.dto.ewallet.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class EwalletInfoResponse {
    String userId;
    String balance;
    Double temporaryBalance;
    String status;
    boolean isActive;
    String createdAt;
    String updatedAt;
    List<HistoryTransactionResponse> historyTransactions; // List of history transactions associated with the e-wallet
}
