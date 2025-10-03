package com.bgx.ewallet_service.controller;

import com.bgx.ewallet_service.service.implementation.EwalletServiceImplementation;
import com.bgx.ewallet_service.service.intf.EwalletService;
import org.springframework.web.bind.annotation.*;


import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import tam.dto.ApiResponse;
import tam.dto.ewallet.request.EwalletCreationRequest;
import tam.dto.ewallet.response.EwalletInfoResponse;
import tam.dto.ewallet.response.HistoryTransactionResponse;

import java.util.List;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class InternalEwalletController {
    EwalletService ewalletService;
    @PostMapping("/internal/create")
    public ApiResponse<EwalletInfoResponse> createEwallet(@RequestBody EwalletCreationRequest request) {
        return ApiResponse.<EwalletInfoResponse>builder()
                .result(ewalletService.create(request))
                .build();
    }

    @GetMapping("/internal/{ewalletId}")
    public ApiResponse<EwalletInfoResponse> getEwalletById(@PathVariable String ewalletId) {
        return ApiResponse.<EwalletInfoResponse>builder()
                .result(ewalletService.getEwalletById(ewalletId))
                .build();
    }

    @GetMapping("/internal/{userId}")
    public ApiResponse<EwalletInfoResponse> getEwalletByUserId(@PathVariable String userId) {
        return ApiResponse.<EwalletInfoResponse>builder()
                .result(ewalletService.getEwalletByUserId(userId))
                .build();
    }

    @GetMapping("/internal/all")
    public ApiResponse<List<EwalletInfoResponse>> getAllEwallets() {
        return ApiResponse.<List<EwalletInfoResponse>>builder()
                .result(ewalletService.getAllEwallets())
                .build();
    }

    @PutMapping("/internal/update/{ewalletId}")
    public ApiResponse<EwalletInfoResponse> updateEwallet(
            @PathVariable String ewalletId,
            @RequestBody EwalletCreationRequest request) {
        return ApiResponse.<EwalletInfoResponse>builder()
                .result(ewalletService.updateEwallet(request, ewalletId))
                .build();
    }

    @DeleteMapping("/internal/delete/{ewalletId}")
    public ApiResponse<Boolean> deleteEwallet(@PathVariable String ewalletId) {
        return ApiResponse.<Boolean>builder()
                .result(ewalletService.deleteEwallet(ewalletId))
                .build();
    }

    @PutMapping("/internal/changeStatus/{ewalletId}")
    public ApiResponse<EwalletInfoResponse> changeStatusActiveOfEwallet(@PathVariable String ewalletId) {
        return ApiResponse.<EwalletInfoResponse>builder()
                .result(ewalletService.changeStatusActiveOfEwallet(ewalletId))
                .build();
    }

    @PostMapping("/internal/transfer")
    public ApiResponse<HistoryTransactionResponse> transferToAnotherEwallet(
            @RequestBody String ewalletId,
            @RequestBody String targetEwalletId,
            @RequestBody Double amount) {
        return ApiResponse.<HistoryTransactionResponse>builder()
                .result(ewalletService.transferToAnotherEwallet(ewalletId, targetEwalletId, amount))
                .build();
    }

    @PostMapping("/internal/deduct/{gateId}")
    public ApiResponse<HistoryTransactionResponse> deduct(
            @RequestBody String ewalletId,
            @RequestBody Double amount) {
        return ApiResponse.<HistoryTransactionResponse>builder()
                .result(ewalletService.deduct(ewalletId, amount))
                .build();
    }
}
