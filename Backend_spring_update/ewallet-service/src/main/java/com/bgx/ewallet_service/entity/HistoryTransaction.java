package com.bgx.ewallet_service.entity;

import java.time.Instant;

import jakarta.persistence.*;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Entity
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class HistoryTransaction {
    @Id
    @GeneratedValue(strategy = jakarta.persistence.GenerationType.UUID)
    String transactionId; // Unique identifier for the transaction

    Double originalAmount;
    Double amount; // Amount of the transaction

    @Builder.Default
    String target = "NONE";

    @Lob
    String description; // Description of the transaction

    Instant createdAt; // Timestamp of when the transaction was created

    @ManyToOne
    @JoinColumn(name = "ewalletId", nullable = false)
    Ewallet ewallet; // Reference to the e-wallet associated with the transaction

    @PrePersist
    public void prePersist() {
        Instant now = Instant.now();
        createdAt = now;
    }
}
