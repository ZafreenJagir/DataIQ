
package com.dataiq.Backend.controller;

import com.dataiq.Backend.entity.Dataset;
import com.dataiq.Backend.entity.ReviewDecision;
import com.dataiq.Backend.repository.DatasetRepository;
import com.dataiq.Backend.repository.ReviewDecisionRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;

@RestController
@RequestMapping("/api/review-decisions")
@CrossOrigin(origins = "http://localhost:5173")
public class ReviewDecisionController {

    private final ReviewDecisionRepository reviewRepository;
    private final DatasetRepository datasetRepository;

    public ReviewDecisionController(
            ReviewDecisionRepository reviewRepository,
            DatasetRepository datasetRepository) {

        this.reviewRepository = reviewRepository;
        this.datasetRepository = datasetRepository;
    }

    // SAVE A RESEARCHER DECISION
    @PostMapping("/{datasetId}")
    public ResponseEntity<?> saveDecision(
            @PathVariable String datasetId,
            @RequestBody DecisionRequest request) {

        try {
            if (request.issueId() == null ||
                request.issueId().isBlank() ||
                request.issueTitle() == null ||
                request.issueTitle().isBlank() ||
                request.decision() == null) {

                return ResponseEntity.badRequest().body(
                        Map.of("error", "Required decision details are missing.")
                );
            }

            String decision = request.decision().trim().toUpperCase();

            if (!decision.equals("APPROVED") &&
                !decision.equals("REJECTED")) {

                return ResponseEntity.badRequest().body(
                        Map.of("error", "Decision must be APPROVED or REJECTED.")
                );
            }

            Dataset dataset = datasetRepository.findById(datasetId)
                    .orElse(null);

            if (dataset == null) {
                return ResponseEntity.notFound().build();
            }

            ReviewDecision review = new ReviewDecision();

            review.setDataset(dataset);
            review.setIssueId(request.issueId());
            review.setIssueTitle(request.issueTitle());
            review.setEvidence(request.evidence());
            review.setSuggestedCorrection(request.suggestedCorrection());
            review.setRisks(request.risks());
            review.setResearcherReview(request.researcherReview());
            review.setDecision(decision);
            review.setResearcherComment(request.researcherComment());

            ReviewDecision saved = reviewRepository.save(review);

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("message", "Researcher decision saved successfully.");
            response.put("id", saved.getId());
            response.put("decision", saved.getDecision());
            response.put("decidedAt", saved.getDecidedAt());

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            e.printStackTrace();

            return ResponseEntity.internalServerError().body(
                    Map.of("error", "Unable to save researcher decision.")
            );
        }
    }

    // GET DECISION HISTORY FOR A DATASET
    @GetMapping("/{datasetId}")
    public ResponseEntity<?> getDecisions(
            @PathVariable String datasetId) {

        if (!datasetRepository.existsById(datasetId)) {
            return ResponseEntity.notFound().build();
        }

        List<Map<String, Object>> decisions =
                reviewRepository
                        .findByDataset_IdOrderByDecidedAtDesc(datasetId)
                        .stream()
                        .map(review -> {

                            Map<String, Object> item = new LinkedHashMap<>();

                            item.put("id", review.getId());
                            item.put("datasetId", datasetId);
                            item.put("issueId", review.getIssueId());
                            item.put("issueTitle", review.getIssueTitle());
                            item.put("evidence", review.getEvidence());
                            item.put("suggestedCorrection", review.getSuggestedCorrection());
                            item.put("risks", review.getRisks());
                            item.put("researcherReview", review.getResearcherReview());
                            item.put("decision", review.getDecision());
                            item.put("researcherComment", review.getResearcherComment());
                            item.put("decidedAt", review.getDecidedAt());

                            return item;
                        })
                        .toList();

        return ResponseEntity.ok(decisions);
    }

    public record DecisionRequest(
            String issueId,
            String issueTitle,
            String evidence,
            String suggestedCorrection,
            String risks,
            String researcherReview,
            String decision,
            String researcherComment
    ) {
    }
}
