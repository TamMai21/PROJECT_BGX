package com.bgx.ewallet_service.service.intf;

import java.util.List;

import com.bgx.ewallet_service.entity.Ewallet;

import tam.dto.ewallet.request.EwalletCreationRequest;
import tam.dto.ewallet.response.EwalletInfoResponse;
import tam.dto.ewallet.response.HistoryTransactionResponse;

public interface EwalletService {
    boolean isEwalletActive(Ewallet ewallet);

    EwalletInfoResponse create(EwalletCreationRequest request);

    EwalletInfoResponse getEwalletById(String ewalletId);

    EwalletInfoResponse getEwalletByUserId(String userId);

    List<EwalletInfoResponse> getAllEwallets();

    EwalletInfoResponse updateEwallet(EwalletCreationRequest request, String ewalletId);

    boolean deleteEwallet(String ewalletId);

    EwalletInfoResponse changeStatusActiveOfEwallet(String ewalletId);

    HistoryTransactionResponse transferToAnotherEwallet(String ewalletId, String targetEwalletId, Double amount);

    HistoryTransactionResponse deduct(String ewalletId, Double amount);
}
