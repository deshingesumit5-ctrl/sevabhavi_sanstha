package com.SevabhaviSanstha.repository;

import com.SevabhaviSanstha.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Integer> {
    List<Payment> findAllByOrderByPaymentDateDesc();
    List<Payment> findByMemberId(Integer memberId);
    Optional<Payment> findFirstByRegistrationTypeIgnoreCaseAndRegistrationIdOrderByIdDesc(String registrationType, Integer registrationId);
}
