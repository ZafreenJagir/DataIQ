
package com.dataiq.Backend.controller;

import com.dataiq.Backend.entity.QualityIssue;
import com.dataiq.Backend.repository.QualityAssessmentRepository;
import com.dataiq.Backend.repository.QualityIssueRepository;
import com.dataiq.Backend.service.QualityAssessmentService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/quality-assessment")
@CrossOrigin(origins = "http://localhost:5173")
public class QualityAssessmentController {

    private final QualityAssessmentService assessmentService;
    private final QualityAssessmentRepository assessmentRepository;
    private final QualityIssueRepository issueRepository;

    public QualityAssessmentController(
            QualityAssessmentService assessmentService,
            QualityAssessmentRepository assessmentRepository,
            QualityIssueRepository issueRepository) {

        this.assessmentService = assessmentService;
        this.assessmentRepository = assessmentRepository;
        this.issueRepository = issueRepository;
    }

    // RUN QUALITY ASSESSMENT

    @PostMapping("/{datasetId}")
    public ResponseEntity<?> assessDataset(
            @PathVariable String datasetId) {

        try {

            Map<String, Object> result =
                    assessmentService.assessDataset(datasetId);

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest().body(e.getMessage());

        } catch (Exception e) {

            e.printStackTrace();

            return ResponseEntity.internalServerError()
                    .body("Quality assessment failed. Check backend logs.");
        }
    }

    // GET ASSESSMENT HISTORY

    @GetMapping("/{datasetId}")
    public ResponseEntity<?> getAssessmentHistory(
            @PathVariable String datasetId) {

        return ResponseEntity.ok(
                assessmentRepository
                        .findByDatasetIdOrderByAssessedAtDesc(datasetId)
        );
    }

    // GET SAVED ISSUE DETAILS

    @GetMapping("/{datasetId}/issues")
    public ResponseEntity<?> getSavedIssues(
            @PathVariable String datasetId) {

        try {

            var assessments = assessmentRepository
                    .findByDatasetIdOrderByAssessedAtDesc(datasetId);

            if (assessments.isEmpty()) {
                return ResponseEntity.ok(
                        Collections.emptyMap()
                );
            }

            var latestAssessment = assessments.get(0);

            List<QualityIssue> savedIssues =
                    issueRepository
                            .findByAssessment_IdOrderByRowNumberAsc(
                                    latestAssessment.getId()
                            );

            List<Map<String, Object>> issues = new ArrayList<>();

            for (QualityIssue issue : savedIssues) {

                Map<String, Object> item = new LinkedHashMap<>();

                item.put("rowNumber", issue.getRowNumber());
                item.put("column", issue.getColumnName());
                item.put("originalValue", issue.getOriginalValue());
                item.put("issueType", issue.getIssueType());
                item.put("explanation", issue.getExplanation());

                issues.add(item);
            }

            Map<String, Object> result = new LinkedHashMap<>();

            result.put("assessmentId", latestAssessment.getId());
            result.put("datasetId", datasetId);
            result.put("datasetName",
                    latestAssessment.getDataset().getOriginalName());

            result.put("issues", issues);
            result.put("issueDetailsTotal",
                    issueRepository.countByAssessment_Id(
                            latestAssessment.getId()));

            result.put("issueDetailsLimit", 5000);

            result.put("issueDetailsTruncated",
                    latestAssessment.getTotalIssues() != null
                            && issueRepository.countByAssessment_Id(
                                    latestAssessment.getId()) < 
                                    latestAssessment.getTotalIssues());

            return ResponseEntity.ok(result);

        } catch (Exception e) {

            e.printStackTrace();

            return ResponseEntity.internalServerError()
                    .body("Unable to retrieve saved issue details.");
        }
    }
}
