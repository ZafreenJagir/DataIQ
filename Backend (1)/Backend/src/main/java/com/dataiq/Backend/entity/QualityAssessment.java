
package com.dataiq.Backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "quality_assessments")
public class QualityAssessment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne
    @JoinColumn(name = "dataset_id", nullable = false)
    private Dataset dataset;

    private Long totalIssues;
    private Long missingValues;
    private Long duplicateRows;
    private Long invalidValues;
    private Long inconsistentValues;
    private Long outliers;
    private Long typeMismatch;

    private LocalDateTime assessedAt;

    public QualityAssessment() {}

    @PrePersist
    public void prePersist() {
        if (assessedAt == null) {
            assessedAt = LocalDateTime.now();
        }
    }

    public String getId() {
        return id;
    }

    public Dataset getDataset() {
        return dataset;
    }

    public void setDataset(Dataset dataset) {
        this.dataset = dataset;
    }

    public Long getTotalIssues() {
        return totalIssues;
    }

    public void setTotalIssues(Long totalIssues) {
        this.totalIssues = totalIssues;
    }

    public Long getMissingValues() {
        return missingValues;
    }

    public void setMissingValues(Long missingValues) {
        this.missingValues = missingValues;
    }

    public Long getDuplicateRows() {
        return duplicateRows;
    }

    public void setDuplicateRows(Long duplicateRows) {
        this.duplicateRows = duplicateRows;
    }

    public Long getInvalidValues() {
        return invalidValues;
    }

    public void setInvalidValues(Long invalidValues) {
        this.invalidValues = invalidValues;
    }

    public Long getInconsistentValues() {
        return inconsistentValues;
    }

    public void setInconsistentValues(Long inconsistentValues) {
        this.inconsistentValues = inconsistentValues;
    }

    public Long getOutliers() {
        return outliers;
    }

    public void setOutliers(Long outliers) {
        this.outliers = outliers;
    }

    public Long getTypeMismatch() {
        return typeMismatch;
    }

    public void setTypeMismatch(Long typeMismatch) {
        this.typeMismatch = typeMismatch;
    }

    public LocalDateTime getAssessedAt() {
        return assessedAt;
    }
}
