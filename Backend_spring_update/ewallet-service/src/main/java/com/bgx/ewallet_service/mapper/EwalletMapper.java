package com.bgx.ewallet_service.mapper;

import java.util.List;
import java.util.stream.Collectors;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.bgx.ewallet_service.entity.Ewallet;
import com.bgx.ewallet_service.entity.HistoryTransaction;

import tam.dto.ewallet.request.EwalletCreationRequest;
import tam.dto.ewallet.response.EwalletInfoResponse;
import tam.dto.ewallet.response.HistoryTransactionResponse;

@Mapper(componentModel = "spring")
public interface EwalletMapper {

    @Mapping(target = "historyTransactions", ignore = true)
    Ewallet toEwallet(EwalletCreationRequest request);

    @Mapping(target = "balance", expression = "java(String.format(\"%.0f\", ewallet.getBalance()))")
    @Mapping(
            target = "createdAt",
            expression = "java(ewallet.getCreatedAt() != null ? ewallet.getCreatedAt().toString() : null)")
    @Mapping(
            target = "updatedAt",
            expression = "java(ewallet.getUpdatedAt() != null ? ewallet.getUpdatedAt().toString() : null)")
    @Mapping(
            target = "historyTransactions",
            expression = "java(mapHistoryTransactions(ewallet.getHistoryTransactions()))")
    EwalletInfoResponse toEwalletInfoResponse(Ewallet ewallet);

    // Map từng HistoryTransaction sang HistoryTransactionResponse
    default List<HistoryTransactionResponse> mapHistoryTransactions(List<HistoryTransaction> transactions) {
        if (transactions == null) return null;
        return transactions.stream()
                .map(tx -> HistoryTransactionResponse.builder()
                        .transactionId(tx.getTransactionId())
                        .originalAmount(tx.getOriginalAmount())
                        .amount(tx.getAmount())
                        .target(tx.getTarget())
                        .description(tx.getDescription())
                        .createdAt(tx.getCreatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    void updateEwalletFromRequest(EwalletCreationRequest request, Ewallet ewallet);
}
