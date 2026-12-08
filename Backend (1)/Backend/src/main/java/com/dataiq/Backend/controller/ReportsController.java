
package com.dataiq.Backend.controller;

import com.dataiq.Backend.service.ReportsService;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reports")
@CrossOrigin(origins = "http://localhost:5173")
public class ReportsController {

    private final ReportsService reportsService;

    public ReportsController(ReportsService reportsService) {
        this.reportsService = reportsService;
    }

    // Research Report
    @GetMapping("/{datasetId}/pdf")
    public ResponseEntity<?> downloadResearchReport(
            @PathVariable String datasetId) {

        return generatePdf(
                () -> reportsService.generateResearchReport(datasetId),
                "DataIQ_Research_Report.pdf"
        );
    }

    // Quality Assessment Report
    @GetMapping("/{datasetId}/quality")
    public ResponseEntity<?> downloadQualityAssessmentReport(
            @PathVariable String datasetId) {

        return generatePdf(
                () -> reportsService.generateQualityAssessmentReport(datasetId),
                "DataIQ_Quality_Assessment_Report.pdf"
        );
    }

    // Correction History Report
    @GetMapping("/{datasetId}/correction-history")
    public ResponseEntity<?> downloadCorrectionHistoryReport(
            @PathVariable String datasetId) {

        return generatePdf(
                () -> reportsService.generateCorrectionHistoryReport(datasetId),
                "DataIQ_Correction_History_Report.pdf"
        );
    }

    private ResponseEntity<?> generatePdf(
            PdfGenerator generator,
            String fileName) {

        try {
            byte[] pdf = generator.generate();

            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_PDF)
                    .header(
                            HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\"" + fileName + "\""
                    )
                    .body(pdf);

        } catch (IllegalArgumentException exception) {

            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .contentType(MediaType.TEXT_PLAIN)
                    .body(exception.getMessage());

        } catch (Exception exception) {

            exception.printStackTrace();

            return ResponseEntity.status(
                    HttpStatus.INTERNAL_SERVER_ERROR)
                    .contentType(MediaType.TEXT_PLAIN)
                    .body("Unable to generate the requested PDF report.");
        }
    }

    @FunctionalInterface
    private interface PdfGenerator {
        byte[] generate() throws Exception;
    }
}
