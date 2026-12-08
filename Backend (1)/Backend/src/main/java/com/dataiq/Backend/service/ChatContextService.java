
package com.dataiq.Backend.service;

import com.dataiq.Backend.entity.Dataset;
import com.dataiq.Backend.entity.QualityAssessment;
import com.dataiq.Backend.entity.QualityIssue;

import com.dataiq.Backend.repository.DatasetRepository;
import com.dataiq.Backend.repository.QualityAssessmentRepository;
import com.dataiq.Backend.repository.QualityIssueRepository;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ChatContextService {

    private final DatasetRepository datasetRepository;
    private final QualityAssessmentRepository assessmentRepository;
    private final QualityIssueRepository issueRepository;

    public ChatContextService(
            DatasetRepository datasetRepository,
            QualityAssessmentRepository assessmentRepository,
            QualityIssueRepository issueRepository) {

        this.datasetRepository = datasetRepository;
        this.assessmentRepository = assessmentRepository;
        this.issueRepository = issueRepository;
    }

    public String buildDatasetContext(String datasetId) {

        if (datasetId == null || datasetId.isBlank()) {
            return "No dataset was selected.";
        }

        Dataset dataset = datasetRepository.findById(datasetId)
                .orElseThrow(() ->
                    new IllegalArgumentException("Dataset not found.")
                );

        List<QualityAssessment> assessments =
                assessmentRepository
                    .findByDatasetIdOrderByAssessedAtDesc(datasetId);

        if (assessments.isEmpty()) {
            return "Dataset: " + dataset.getOriginalName()
                    + ". No quality assessment is available yet.";
        }

        QualityAssessment assessment = assessments.get(0);

        StringBuilder context = new StringBuilder();

        context.append("DATASET INFORMATION\n");
        context.append("Dataset name: ")
                .append(dataset.getOriginalName()).append("\n");

        context.append("\nQUALITY ASSESSMENT\n");
        context.append("Total issues: ")
                .append(assessment.getTotalIssues()).append("\n");
        context.append("Missing values: ")
                .append(assessment.getMissingValues()).append("\n");
        context.append("Duplicate rows: ")
                .append(assessment.getDuplicateRows()).append("\n");
        context.append("Invalid values: ")
                .append(assessment.getInvalidValues()).append("\n");
        context.append("Inconsistent values: ")
                .append(assessment.getInconsistentValues()).append("\n");
        context.append("Outliers: ")
                .append(assessment.getOutliers()).append("\n");
        context.append("Type mismatches: ")
                .append(assessment.getTypeMismatch()).append("\n");

        List<QualityIssue> issues =
                issueRepository.findByAssessment_IdOrderByRowNumberAsc(
                        assessment.getId()
                );

        context.append("\nSAVED QUALITY ISSUE EXAMPLES\n");

        int limit = Math.min(issues.size(), 30);

        for (int i = 0; i < limit; i++) {

            QualityIssue issue = issues.get(i);

            context.append("\nIssue ").append(i + 1).append("\n");
            context.append("Row: ")
                    .append(issue.getRowNumber()).append("\n");
            context.append("Column: ")
                    .append(issue.getColumnName()).append("\n");
            context.append("Value: ")
                    .append(issue.getOriginalValue()).append("\n");
            context.append("Type: ")
                    .append(issue.getIssueType()).append("\n");
            context.append("Explanation: ")
                    .append(issue.getExplanation()).append("\n");
        }

        context.append("\nOnly ")
                .append(limit)
                .append(" saved issue examples are included.");

        return context.toString();
    }
}
