package com.bgx.ewallet_service.entity;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.Instant;
import java.util.List;
import java.util.Set;

@Entity
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Ewallet {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String ewalletId;
    String userId;
    @Builder.Default
    String status = "ACTIVE"; // ACTIVE, INACTIVE, BLOCKED
    Double balance = 100000.0; // Balance in the e-wallet, default is 0.0
    Double temporaryBalance = 10000.0; // so du co the tam ung
    String password; // Password for the e-wallet
    String securityCode;
    boolean isActive;
    Instant createdAt;
    Instant updatedAt;
    @OneToMany(mappedBy = "ewallet", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    List<HistoryTransaction> historyTransactions; // Set of history transactions associated with the e-wallet
//    List<Object> linkedAccounts; // List of linked accounts (e.g., bank accounts, cards)

    @PrePersist
    public void prePersist() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = Instant.now();
    }

}
