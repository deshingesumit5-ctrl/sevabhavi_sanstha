package com.SevabhaviSanstha.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class DonationPurposeSummaryDTO {
    private Integer id;
    private String code;
    private String nameEn;
    private String nameMr;
    private String descriptionMr;
    private Boolean isActive;
    private BigDecimal targetAmount;
    private BigDecimal collectedAmount;
    private Long donorCount;
}
