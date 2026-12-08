
package com.dataiq.Backend.entity;

import jakarta.persistence.*;

@Entity
@Table(
    name = "quality_issues",
    indexes = {
        @Index(
            name = "idx_quality_issue_assessment",
            columnList = "assessment_id"
        )
    }
)
public class QualityIssue {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "assessment_id", nullable = false)
    private QualityAssessment assessment;

    @Column(nullable = false)
    private Integer rowNumber;

    @Column(length = 500)
    private String columnName;

    @Column(columnDefinition = "TEXT")
    private String originalValue;

    @Column(nullable = false, length = 100)
    private String issueType;

    @Column(columnDefinition = "TEXT")
    private String explanation;

    public QualityIssue() {
    }

    public String getId() {
        return id;
    }

    public QualityAssessment getAssessment() {
        return assessment;
    }

    public void setAssessment(QualityAssessment assessment) {
        this.assessment = assessment;
    }

    public Integer getRowNumber() {
        return rowNumber;
    }

    public void setRowNumber(Integer rowNumber) {
        this.rowNumber = rowNumber;
    }

    public String getColumnName() {
        return columnName;
    }

    public void setColumnName(String columnName) {
        this.columnName = columnName;
    }

    public String getOriginalValue() {
        return originalValue;
    }

    public void setOriginalValue(String originalValue) {
        this.originalValue = originalValue;
    }

    public String getIssueType() {
        return issueType;
    }

    public void setIssueType(String issueType) {
        this.issueType = issueType;
    }

    public String getExplanation() {
        return explanation;
    }

    public void setExplanation(String explanation) {
        this.explanation = explanation;
    }
}
