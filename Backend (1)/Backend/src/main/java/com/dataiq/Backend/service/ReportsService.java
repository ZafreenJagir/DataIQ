
package com.dataiq.Backend.service;

import com.dataiq.Backend.entity.Dataset;
import com.dataiq.Backend.entity.QualityAssessment;
import com.dataiq.Backend.entity.QualityIssue;
import com.dataiq.Backend.entity.ReviewDecision;

import com.dataiq.Backend.repository.DatasetRepository;
import com.dataiq.Backend.repository.QualityAssessmentRepository;
import com.dataiq.Backend.repository.QualityIssueRepository;
import com.dataiq.Backend.repository.ReviewDecisionRepository;

import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Chunk;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfWriter;

import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.util.List;

@Service
public class ReportsService {

    private final DatasetRepository datasetRepository;
    private final QualityAssessmentRepository assessmentRepository;
    private final QualityIssueRepository issueRepository;
    private final ReviewDecisionRepository reviewDecisionRepository;

    public ReportsService(
            DatasetRepository datasetRepository,
            QualityAssessmentRepository assessmentRepository,
            QualityIssueRepository issueRepository,
            ReviewDecisionRepository reviewDecisionRepository) {

        this.datasetRepository = datasetRepository;
        this.assessmentRepository = assessmentRepository;
        this.issueRepository = issueRepository;
        this.reviewDecisionRepository = reviewDecisionRepository;
    }
    
public byte[] generateQualityAssessmentReport(String datasetId)
        throws Exception {

    Dataset dataset = datasetRepository.findById(datasetId)
            .orElseThrow(() ->
                    new IllegalArgumentException("Dataset not found."));

    List<QualityAssessment> assessments =
            assessmentRepository
                    .findByDatasetIdOrderByAssessedAtDesc(datasetId);

    ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
    Document document = new Document();

    PdfWriter.getInstance(document, outputStream);
    document.open();

    Font titleFont = FontFactory.getFont(
            FontFactory.HELVETICA_BOLD, 20);

    Font headingFont = FontFactory.getFont(
            FontFactory.HELVETICA_BOLD, 14);

    Font normalFont = FontFactory.getFont(
            FontFactory.HELVETICA, 10);

    Paragraph title = new Paragraph(
            "DataIQ - Quality Assessment Report", titleFont);
    title.setAlignment(Element.ALIGN_CENTER);
    document.add(title);

    document.add(new Paragraph(" "));
    document.add(new Paragraph(
            "Dataset: " + safe(dataset.getOriginalName()), normalFont));
    document.add(new Paragraph(
            "Dataset ID: " + safe(dataset.getId()), normalFont));
    document.add(new Paragraph(
            "Generated At: " + java.time.LocalDateTime.now(), normalFont));

    document.add(new Paragraph(" "));
    document.add(new Paragraph(
            "Quality Assessment Summary", headingFont));

    if (assessments.isEmpty()) {
        document.add(new Paragraph(
                "No quality assessment has been recorded for this dataset.",
                normalFont));
    } else {
        QualityAssessment latest = assessments.get(0);

        document.add(new Paragraph(
                "Assessment Date: " + latest.getAssessedAt(), normalFont));

        PdfPTable summaryTable = new PdfPTable(2);
        summaryTable.setWidthPercentage(100);

        addHeader(summaryTable, "Quality Metric");
        addHeader(summaryTable, "Detected Count");

        addRow(summaryTable, "Total Issues", latest.getTotalIssues());
        addRow(summaryTable, "Missing Values", latest.getMissingValues());
        addRow(summaryTable, "Duplicate Rows", latest.getDuplicateRows());
        addRow(summaryTable, "Invalid Values", latest.getInvalidValues());
        addRow(summaryTable, "Inconsistent Values",
                latest.getInconsistentValues());
        addRow(summaryTable, "Outliers", latest.getOutliers());
        addRow(summaryTable, "Type Mismatches", latest.getTypeMismatch());

        document.add(summaryTable);

        document.add(new Paragraph(" "));
        document.add(new Paragraph(
                "Detected Issue Details", headingFont));

        List<QualityIssue> issues =
                issueRepository.findByAssessment_IdOrderByRowNumberAsc(
                        latest.getId());

        if (issues.isEmpty()) {
            document.add(new Paragraph(
                    "No individual issue records are available.",
                    normalFont));
        } else {
            PdfPTable issueTable =
                    new PdfPTable(new float[]{1, 2, 2, 3, 4});

            issueTable.setWidthPercentage(100);

            addHeader(issueTable, "Row");
            addHeader(issueTable, "Column");
            addHeader(issueTable, "Issue Type");
            addHeader(issueTable, "Original Value");
            addHeader(issueTable, "Explanation");

            int limit = Math.min(issues.size(), 300);

            for (int i = 0; i < limit; i++) {
                QualityIssue issue = issues.get(i);

                addCell(issueTable,
                        String.valueOf(issue.getRowNumber()));
                addCell(issueTable, issue.getColumnName());
                addCell(issueTable, issue.getIssueType());
                addCell(issueTable, issue.getOriginalValue());
                addCell(issueTable, issue.getExplanation());
            }

            document.add(issueTable);

            if (issues.size() > limit) {
                document.add(new Paragraph(
                        "Showing the first " + limit
                        + " issue records out of "
                        + issues.size() + " records.",
                        normalFont));
            }
        }
    }

    document.add(new Paragraph(" "));
    document.add(new Paragraph(
            "Generated by DataIQ - Intelligent Survey Data Quality Assessment System",
            normalFont));

    document.close();

    return outputStream.toByteArray();
}


public byte[] generateCorrectionHistoryReport(String datasetId)
        throws Exception {

    Dataset dataset = datasetRepository.findById(datasetId)
            .orElseThrow(() ->
                    new IllegalArgumentException("Dataset not found."));

    List<ReviewDecision> decisions =
            reviewDecisionRepository
                    .findByDataset_IdOrderByDecidedAtDesc(datasetId);

    ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
    Document document = new Document();

    PdfWriter.getInstance(document, outputStream);
    document.open();

    Font titleFont = FontFactory.getFont(
            FontFactory.HELVETICA_BOLD, 20);

    Font headingFont = FontFactory.getFont(
            FontFactory.HELVETICA_BOLD, 14);

    Font normalFont = FontFactory.getFont(
            FontFactory.HELVETICA, 10);

    Paragraph title = new Paragraph(
            "DataIQ - Correction History Report", titleFont);
    title.setAlignment(Element.ALIGN_CENTER);
    document.add(title);

    document.add(new Paragraph(" "));
    document.add(new Paragraph(
            "Dataset: " + safe(dataset.getOriginalName()), normalFont));
    document.add(new Paragraph(
            "Dataset ID: " + safe(dataset.getId()), normalFont));
    document.add(new Paragraph(
            "Generated At: " + java.time.LocalDateTime.now(), normalFont));

    document.add(new Paragraph(" "));
    document.add(new Paragraph(
            "Researcher Decision History", headingFont));

    if (decisions.isEmpty()) {
        document.add(new Paragraph(
                "No researcher decisions have been recorded for this dataset.",
                normalFont));
    } else {
        PdfPTable table = new PdfPTable(2);
        table.setWidthPercentage(100);

        addHeader(table, "Field");
        addHeader(table, "Details");

        for (ReviewDecision decision : decisions) {
            addRow(table, "Issue ID", decision.getIssueId());
            addRow(table, "Issue Title", decision.getIssueTitle());
            addRow(table, "Decision", decision.getDecision());
            addRow(table, "Evidence", decision.getEvidence());
            addRow(table, "Suggested Correction",
                    decision.getSuggestedCorrection());
            addRow(table, "Risks", decision.getRisks());
            addRow(table, "Researcher Review",
                    decision.getResearcherReview());
            addRow(table, "Researcher Comment",
                    decision.getResearcherComment());
            addRow(table, "Decision Date", decision.getDecidedAt());

            addRow(table, " ", " ");
        }

        document.add(table);
    }

    document.add(new Paragraph(" "));
    document.add(new Paragraph(
            "Original dataset records remain unchanged. "
            + "This report documents researcher decisions.",
            normalFont));

    document.add(new Paragraph(
            "Generated by DataIQ - Intelligent Survey Data Quality Assessment System",
            normalFont));

    document.close();

    return outputStream.toByteArray();
}

    public byte[] generateResearchReport(String datasetId) throws Exception {

        Dataset dataset = datasetRepository.findById(datasetId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Dataset not found."));

        List<QualityAssessment> assessments =
                assessmentRepository
                        .findByDatasetIdOrderByAssessedAtDesc(datasetId);

        List<ReviewDecision> decisions =
                reviewDecisionRepository
                        .findByDataset_IdOrderByDecidedAtDesc(datasetId);

        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();

        Document document = new Document();

        PdfWriter.getInstance(document, outputStream);

        document.open();

        Font titleFont = FontFactory.getFont(
                FontFactory.HELVETICA_BOLD, 20);

        Font headingFont = FontFactory.getFont(
                FontFactory.HELVETICA_BOLD, 14);

        Font normalFont = FontFactory.getFont(
                FontFactory.HELVETICA, 10);

        Paragraph title = new Paragraph(
                "DataIQ - Research Report", titleFont);

        title.setAlignment(Element.ALIGN_CENTER);
        document.add(title);

        document.add(new Paragraph(" "));
        document.add(new Paragraph(
                "Dataset Information", headingFont));

        document.add(new Paragraph(
                "Dataset Name: " + safe(dataset.getOriginalName()),
                normalFont));

        document.add(new Paragraph(
                "Dataset ID: " + safe(dataset.getId()),
                normalFont));

        document.add(new Paragraph(
                "File Type: " + safe(dataset.getFileType()),
                normalFont));

        document.add(new Paragraph(
                "File Size: " + dataset.getFileSize() + " bytes",
                normalFont));

        document.add(new Paragraph(
                "Uploaded At: " + dataset.getUploadedAt(),
                normalFont));

        document.add(new Paragraph(" "));
        document.add(new Paragraph(
                "Quality Assessment Summary", headingFont));

        if (assessments.isEmpty()) {

            document.add(new Paragraph(
                    "No quality assessment has been recorded for this dataset.",
                    normalFont));

        } else {

            QualityAssessment latest = assessments.get(0);

            PdfPTable summaryTable = new PdfPTable(2);
            summaryTable.setWidthPercentage(100);

            addHeader(summaryTable, "Metric");
            addHeader(summaryTable, "Count");

            addRow(summaryTable, "Total Issues", latest.getTotalIssues());
            addRow(summaryTable, "Missing Values", latest.getMissingValues());
            addRow(summaryTable, "Duplicate Rows", latest.getDuplicateRows());
            addRow(summaryTable, "Invalid Values", latest.getInvalidValues());
            addRow(summaryTable, "Inconsistent Values", latest.getInconsistentValues());
            addRow(summaryTable, "Outliers", latest.getOutliers());
            addRow(summaryTable, "Type Mismatches", latest.getTypeMismatch());

            document.add(summaryTable);

            document.add(new Paragraph(
                    "Latest Assessment Date: " + latest.getAssessedAt(),
                    normalFont));

            document.add(new Paragraph(" "));
            document.add(new Paragraph(
                    "Detected Quality Issues", headingFont));

            List<QualityIssue> issues =
                    issueRepository.findByAssessment_IdOrderByRowNumberAsc(
                            latest.getId());

            if (issues.isEmpty()) {

                document.add(new Paragraph(
                        "No individual issue records were found.",
                        normalFont));

            } else {

                PdfPTable issueTable = new PdfPTable(
                        new float[]{1, 2, 2, 3, 4});

                issueTable.setWidthPercentage(100);

                addHeader(issueTable, "Row");
                addHeader(issueTable, "Column");
                addHeader(issueTable, "Issue Type");
                addHeader(issueTable, "Original Value");
                addHeader(issueTable, "Explanation");

                for (QualityIssue issue : issues) {

                    addCell(issueTable, String.valueOf(issue.getRowNumber()));
                    addCell(issueTable, issue.getColumnName());
                    addCell(issueTable, issue.getIssueType());
                    addCell(issueTable, issue.getOriginalValue());
                    addCell(issueTable, issue.getExplanation());
                }

                document.add(issueTable);
            }

            document.add(new Paragraph(" "));
            document.add(new Paragraph(
                    "Assessment History", headingFont));

            PdfPTable historyTable = new PdfPTable(2);
            historyTable.setWidthPercentage(100);

            addHeader(historyTable, "Assessment Date");
            addHeader(historyTable, "Total Issues");

            for (QualityAssessment assessment : assessments) {

                addCell(historyTable,
                        String.valueOf(assessment.getAssessedAt()));

                addCell(historyTable,
                        String.valueOf(assessment.getTotalIssues()));
            }

            document.add(historyTable);
        }

        document.add(new Paragraph(" "));
        document.add(new Paragraph(
                "Researcher Correction History", headingFont));

        if (decisions.isEmpty()) {

            document.add(new Paragraph(
                    "No researcher decisions have been recorded.",
                    normalFont));

        } else {

            PdfPTable decisionTable = new PdfPTable(2);
            decisionTable.setWidthPercentage(100);

            addHeader(decisionTable, "Field");
            addHeader(decisionTable, "Details");

            for (ReviewDecision decision : decisions) {

                addRow(decisionTable, "Issue", decision.getIssueTitle());
                addRow(decisionTable, "Decision", decision.getDecision());
                addRow(decisionTable, "Evidence", decision.getEvidence());
                addRow(decisionTable, "Suggested Correction",
                        decision.getSuggestedCorrection());
                addRow(decisionTable, "Risks", decision.getRisks());
                addRow(decisionTable, "Researcher Review",
                        decision.getResearcherReview());
                addRow(decisionTable, "Researcher Comment",
                        decision.getResearcherComment());
                addRow(decisionTable, "Decision Date",
                        decision.getDecidedAt());

                addRow(decisionTable, " ", " ");
            }

            document.add(decisionTable);
        }

        document.add(new Paragraph(" "));
        document.add(new Paragraph(
                "Generated by DataIQ - Intelligent Survey Data Quality Assessment System",
                normalFont));

        document.close();

        return outputStream.toByteArray();
    }

    private void addHeader(PdfPTable table, String text) {

        Font font = FontFactory.getFont(
                FontFactory.HELVETICA_BOLD, 9);

        PdfPCell cell = new PdfPCell(new Phrase(text, font));

        cell.setPadding(6);
        table.addCell(cell);
    }

    private void addCell(PdfPTable table, String text) {

        Font font = FontFactory.getFont(
                FontFactory.HELVETICA, 8);

        PdfPCell cell = new PdfPCell(
                new Phrase(safe(text), font));

        cell.setPadding(5);
        table.addCell(cell);
    }

    private void addRow(PdfPTable table, String label, Object value) {

        addCell(table, label);
        addCell(table, value == null ? "N/A" : String.valueOf(value));
    }

    private String safe(String value) {
        return value == null || value.isBlank() ? "N/A" : value;
    }
}
