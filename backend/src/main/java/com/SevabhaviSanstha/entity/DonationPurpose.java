package com.SevabhaviSanstha.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;

@Entity
@Table(name = "donation_purposes")
@Data
public class DonationPurpose {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "code", nullable = false, unique = true, length = 50)
    private String code;

    @Column(name = "name_en", nullable = false, length = 100)
    private String nameEn;

    @Column(name = "name_mr", nullable = false, length = 100)
    private String nameMr;

    @Column(name = "description_mr", length = 500)
    private String descriptionMr;

    @Column(name = "target_amount", precision = 18, scale = 2)
    private BigDecimal targetAmount = new BigDecimal("1000000.00");

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;
}
