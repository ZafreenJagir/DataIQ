
package com.dataiq.Backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "review_decisions")
public class ReviewDecision {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dataset_id", nullable = false)
    private Dataset dataset;

    @Column(nullable = false)
    private String issueId;

    @Column(nullable = false, length = 1000)
    private String issueTitle;

    @Column(columnDefinition = "TEXT")
    private String evidence;

    @Column(columnDefinition = "TEXT")
    private String suggestedCorrection;

    @Column(columnDefinition = "TEXT")
    private String risks;

    @Column(columnDefinition = "TEXT")
    private String researcherReview;

    @Column(nullable = false)
    private String decision;

    @Column(columnDefinition = "TEXT")
    private String researcherComment;

    @Column(nullable = false)
    private LocalDateTime decidedAt;

    public ReviewDecision() {
    }

    @PrePersist
    public void prePersist() {
        if (decidedAt == null) {
            decidedAt = LocalDateTime.now();
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public Dataset getDataset() { return dataset; }
    public void setDataset(Dataset dataset) { this.dataset = dataset; }

    public String getIssueId() { return issueId; }
    public void setIssueId(String issueId) { this.issueId = issueId; }

    public String getIssueTitle() { return issueTitle; }
    public void setIssueTitle(String issueTitle) { this.issueTitle = issueTitle; }

    public String getEvidence() { return evidence; }
    public void setEvidence(String evidence) { this.evidence = evidence; }

    public String getSuggestedCorrection() { return suggestedCorrection; }
    public void setSuggestedCorrection(String suggestedCorrection) {
        this.suggestedCorrection = suggestedCorrection;
    }

    public String getRisks() { return risks; }
    public void setRisks(String risks) { this.risks = risks; }

    public String getResearcherReview() { return researcherReview; }
    public void setResearcherReview(String researcherReview) {
        this.researcherReview = researcherReview;
    }

    public String getDecision() { return decision; }
    public void setDecision(String decision) { this.decision = decision; }

    public String getResearcherComment() { return researcherComment; }
    public void setResearcherComment(String researcherComment) {
        this.researcherComment = researcherComment;
    }

    public LocalDateTime getDecidedAt() { return decidedAt; }
    public void setDecidedAt(LocalDateTime decidedAt) {
        this.decidedAt = decidedAt;
    }
}
