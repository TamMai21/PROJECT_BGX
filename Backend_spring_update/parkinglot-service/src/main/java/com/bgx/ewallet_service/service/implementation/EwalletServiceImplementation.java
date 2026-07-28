package com.bgx.ewallet_service.service.implementation;

import java.util.List;

import org.springframework.stereotype.Service;

import com.bgx.ewallet_service.entity.Ewallet;
import com.bgx.ewallet_service.entity.HistoryTransaction;
import com.bgx.ewallet_service.mapper.EwalletMapper;
import com.bgx.ewallet_service.repository.EwalletRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import tam.dto.ewallet.request.EwalletCreationRequest;
import tam.dto.ewallet.response.EwalletInfoResponse;
import tam.dto.ewallet.response.HistoryTransactionResponse;
import tam.exception.AppException;
import tam.exception.errorcode.ErrorCode;

@Service("tam")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class EwalletServiceImplementation implements com.bgx.ewallet_service.service.intf.EwalletService {
    EwalletRepository ewalletRepository;
    EwalletMapper ewalletMapper;

    @Override
    public boolean isEwalletActive(Ewallet ewallet) {
        return ewallet != null && ewallet.isActive();
    }

    @Override
    public EwalletInfoResponse create(EwalletCreationRequest request) {
        Ewallet ewallet = ewalletMapper.toEwallet(request);
        return ewalletMapper.toEwalletInfoResponse(ewalletRepository.save(ewallet));
    }

    @Override
    public EwalletInfoResponse getEwalletById(String ewalletId) {
        return ewalletMapper.toEwalletInfoResponse(
                ewalletRepository.findById(ewalletId).orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND)));
    }

    @Override
    public EwalletInfoResponse getEwalletByUserId(String userId) {
        return ewalletMapper.toEwalletInfoResponse(
                ewalletRepository.findByUserId(userId).orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND)));
    }

    @Override
    public List<EwalletInfoResponse> getAllEwallets() {
        return ewalletRepository.findAll().stream()
                .map(ewalletMapper::toEwalletInfoResponse)
                .toList();
    }

    @Override
    public EwalletInfoResponse updateEwallet(EwalletCreationRequest request, String ewalletId) {
        Ewallet ewallet =
                ewalletRepository.findById(ewalletId).orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND));
        ewalletMapper.updateEwalletFromRequest(request, ewallet);
        return ewalletMapper.toEwalletInfoResponse(ewalletRepository.save(ewallet));
    }

    @Override
    public boolean deleteEwallet(String ewalletId) {
        Ewallet ewallet =
                ewalletRepository.findById(ewalletId).orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND));
        ewalletRepository.delete(ewallet);
        return !ewalletRepository.existsById(ewalletId);
    }

    @Override
    public EwalletInfoResponse changeStatusActiveOfEwallet(String ewalletId) {
        Ewallet ewallet =
                ewalletRepository.findById(ewalletId).orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND));
        ewallet.setActive(!ewallet.isActive());
        return ewalletMapper.toEwalletInfoResponse(ewalletRepository.save(ewallet));
    }

    @Override
    public HistoryTransactionResponse transferToAnotherEwallet(
            String ewalletId, String targetEwalletId, Double amount) {

        Ewallet originEwallet =
                ewalletRepository.findById(ewalletId).orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND));
        Ewallet targetEwallet =
                ewalletRepository.findById(targetEwalletId).orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND));

        if (!isEwalletActive(originEwallet) || !isEwalletActive(targetEwallet)) { // vi da vo hieu hoa, can kich hoat
            throw new AppException(ErrorCode.EWALLET_IN_ACTIVE);
        }

        // ko can check

        originEwallet.setBalance(originEwallet.getBalance() - amount);
        targetEwallet.setBalance(targetEwallet.getBalance() + amount);

        HistoryTransaction historyTransactionOrigin = HistoryTransaction.builder()
                .originalAmount(originEwallet.getBalance())
                .amount(amount)
                .target(targetEwallet.getEwalletId())
                .description(String.format("Transferred %.2f VND to e-wallet %s", amount, targetEwallet.getEwalletId()))
                .build();
        HistoryTransaction historyTransactionTarget = HistoryTransaction.builder()
                .originalAmount(targetEwallet.getBalance())
                .amount(amount)
                .target(originEwallet.getEwalletId())
                .description(String.format("Received %.2f VND from ewallet %s", amount, originEwallet.getEwalletId()))
                .build();

        ewalletRepository.save(originEwallet);
        ewalletRepository.save(targetEwallet);

        ewalletRepository.save(historyTransactionOrigin);
        ewalletRepository.save(historyTransactionTarget);

        // push notify

        // ...

        return HistoryTransactionResponse.builder()
                .transactionId(historyTransactionOrigin.getTransactionId())
                .originalAmount(historyTransactionOrigin.getOriginalAmount())
                .amount(historyTransactionOrigin.getAmount())
                .target(historyTransactionOrigin.getTarget())
                .description(historyTransactionOrigin.getDescription())
                .createdAt(historyTransactionOrigin.getCreatedAt())
                .build();
    }

    @Override
    public HistoryTransactionResponse deduct(String ewalletId, Double amount) { // ham tru tien cho luot
        Ewallet originEwallet =
                ewalletRepository.findById(ewalletId).orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND));

        if (!isEwalletActive(originEwallet)) { // vi da vo hieu hoa, can kich hoat
            throw new AppException(ErrorCode.EWALLET_IN_ACTIVE);
        }

        boolean isUsingTemporaryBalance = false; // co ung tien ko

        if (originEwallet.getBalance() < amount) { // tai khoan chinh het tien
            if (originEwallet.getTemporaryBalance() < amount) { // tai khoan tam ung cung het tien
                throw new AppException(ErrorCode.EWALLET_TRANSACTION_FAILED);
            } else { // tai khoan tam ung du tien
                originEwallet.setTemporaryBalance(originEwallet.getTemporaryBalance() - amount);
            }
            isUsingTemporaryBalance = true;
        } else originEwallet.setBalance(originEwallet.getBalance() - amount);

        HistoryTransaction historyTransactionOrigin = HistoryTransaction.builder()
                .originalAmount(originEwallet.getBalance())
                .amount(amount)
                .target("PAYMENT, ADVANCE_PAYMENT")
                .description(
                        isUsingTemporaryBalance
                                ? String.format("Payment for go in")
                                : String.format("Payment for go in. Advance balance used: %.2f VND", amount))
                .build();

        ewalletRepository.save(originEwallet);
        ewalletRepository.save(historyTransactionOrigin);

        // push notify
        // ...

        return HistoryTransactionResponse.builder()
                .transactionId(historyTransactionOrigin.getTransactionId())
                .originalAmount(historyTransactionOrigin.getOriginalAmount())
                .amount(historyTransactionOrigin.getAmount())
                .target(historyTransactionOrigin.getTarget())
                .description(historyTransactionOrigin.getDescription())
                .createdAt(historyTransactionOrigin.getCreatedAt())
                .build();
    }
}
