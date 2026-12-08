
package com.dataiq.Backend.controller;

import com.dataiq.Backend.service.ChatContextService;
import com.dataiq.Backend.service.GeminiChatService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/recommendations")
@CrossOrigin(origins = "http://localhost:5173")
public class AIRecommendationController {

    private final GeminiChatService geminiChatService;
    private final ChatContextService chatContextService;

    public AIRecommendationController(
            GeminiChatService geminiChatService,
            ChatContextService chatContextService) {

        this.geminiChatService = geminiChatService;
        this.chatContextService = chatContextService;
    }

    // TEST ENDPOINT
    @GetMapping("/test")
    public ResponseEntity<?> test() {

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "AI Recommendation Controller is working"
                )
        );
    }

    // GENERATE AI RECOMMENDATIONS
    @PostMapping("/{datasetId}/generate")
    public ResponseEntity<?> generateRecommendations(
            @PathVariable String datasetId) {

        try {

            String datasetContext =
                    chatContextService.buildDatasetContext(datasetId);

            String question = """
                Generate explainable data quality recommendations
                for the selected survey dataset.

                Follow these requirements:

                1. Identify the important data quality issues.
                2. Use only the supplied dataset statistics and issue examples.
                3. Explain why each issue matters.
                4. Suggest a possible correction for each issue.
                5. Explain the risks of applying that correction.
                6. Assign a confidence level: High, Medium or Low.
                7. Explain why you assigned that confidence level.
                8. State what the researcher should review before approval.

                Important:
                - Never invent dataset statistics.
                - Do not assume missing values should always be deleted.
                - Do not automatically modify the dataset.
                - Preserve the original dataset.
                - If there is insufficient evidence, clearly say so.
                - Return clear, structured recommendations.
                """;

            String recommendations =
                    geminiChatService.generateAnswer(
                            question,
                            datasetContext
                    );

            return ResponseEntity.ok(
                    Map.of(
                            "datasetId", datasetId,
                            "recommendations", recommendations
                    )
            );

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest().body(
                    Map.of("error", e.getMessage())
            );

        } catch (Exception e) {

            e.printStackTrace();

            return ResponseEntity.internalServerError().body(
                    Map.of(
                            "error",
                            "Unable to generate AI recommendations."
                    )
            );
        }
    }
}
