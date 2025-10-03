package com.bgx.ewallet_service.repository;

import com.bgx.ewallet_service.entity.Ewallet;
import com.bgx.ewallet_service.entity.HistoryTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface EwalletRepository extends JpaRepository<Ewallet, String> {
    Optional<Ewallet> findByUserId(String userId);
    Optional<HistoryTransaction> save(HistoryTransaction transaction);
}
