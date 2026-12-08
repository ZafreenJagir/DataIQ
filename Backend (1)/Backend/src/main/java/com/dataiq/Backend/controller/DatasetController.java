
package com.dataiq.Backend.controller;

import com.dataiq.Backend.entity.Dataset;
import com.dataiq.Backend.service.DatasetService;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/datasets")
@CrossOrigin(origins = "http://localhost:5173")
public class DatasetController {

    private final DatasetService datasetService;

    public DatasetController(DatasetService datasetService) {
        this.datasetService = datasetService;
    }

    // Upload a new dataset
    @PostMapping("/upload")
    public ResponseEntity<?> uploadDataset(
            @RequestParam("file") MultipartFile file) {

        try {
            Dataset dataset = datasetService.uploadDataset(file);

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(dataset);

        } catch (IllegalArgumentException exception) {

            return ResponseEntity
                    .badRequest()
                    .body(exception.getMessage());

        } catch (IOException exception) {

            return ResponseEntity
                    .internalServerError()
                    .body("Unable to store the uploaded file.");
        }
    }

    // Retrieve all uploaded datasets
    @GetMapping
    public ResponseEntity<List<Dataset>> getAllDatasets() {

        List<Dataset> datasets = datasetService.getAllDatasets();

        return ResponseEntity.ok(datasets);
    }

    // Download original dataset
    @GetMapping("/{datasetId}/download")
    public ResponseEntity<?> downloadDataset(
            @PathVariable String datasetId) {

        try {
            Resource resource =
                    datasetService.downloadOriginalDataset(datasetId);

            Dataset dataset = datasetService.getAllDatasets()
                    .stream()
                    .filter(item -> item.getId().equals(datasetId))
                    .findFirst()
                    .orElseThrow(() ->
                            new IllegalArgumentException("Dataset not found.")
                    );

            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .header(
                            HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\"" +
                                    dataset.getOriginalName() + "\""
                    )
                    .body(resource);

        } catch (IllegalArgumentException exception) {

            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body(exception.getMessage());

        } catch (IOException exception) {

            return ResponseEntity
                    .internalServerError()
                    .body("Unable to download the dataset.");
        }
    }
}
