
package com.dataiq.Backend.controller;

import com.dataiq.Backend.service.DatasetProfilingService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/profiling")
@CrossOrigin(origins = "http://localhost:5173")
public class DatasetProfilingController {

    private final DatasetProfilingService profilingService;

    public DatasetProfilingController(
            DatasetProfilingService profilingService) {
        this.profilingService = profilingService;
    }

    @GetMapping("/{datasetId}")
    public ResponseEntity<?> profileDataset(
            @PathVariable String datasetId) {

        try {
            Map<String, Object> result =
                    profilingService.profileDataset(datasetId);

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest()
                    .body(exception.getMessage());

        } catch (Exception exception) {
            exception.printStackTrace();

            return ResponseEntity.internalServerError()
                    .body("Unable to profile this dataset. Please check the backend logs.");
        }
    }
}
