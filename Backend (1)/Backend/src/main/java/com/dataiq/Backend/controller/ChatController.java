
package com.dataiq.Backend.controller;

import com.dataiq.Backend.dto.ChatRequest;
import com.dataiq.Backend.service.ChatContextService;
import com.dataiq.Backend.service.GeminiChatService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@CrossOrigin(origins = "http://localhost:5173")
public class ChatController {

    private final GeminiChatService geminiChatService;
    private final ChatContextService chatContextService;

    public ChatController(
            GeminiChatService geminiChatService,
            ChatContextService chatContextService) {

        this.geminiChatService = geminiChatService;
        this.chatContextService = chatContextService;
    }

    @PostMapping
    public ResponseEntity<?> chat(@RequestBody ChatRequest request) {

        if (request.getQuestion() == null ||
                request.getQuestion().isBlank()) {

            return ResponseEntity.badRequest().body(
                Map.of("error", "Please enter a question.")
            );
        }

        try {
            String datasetContext =
                    chatContextService.buildDatasetContext(
                            request.getDatasetId()
                    );

            String answer = geminiChatService.generateAnswer(
                    request.getQuestion(),
                    datasetContext
            );

            return ResponseEntity.ok(
                    Map.of("answer", answer)
            );

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(
                    Map.of("error", e.getMessage())
            );

        } catch (Exception e) {
            e.printStackTrace();

            return ResponseEntity.internalServerError().body(
                    Map.of("error", "Unable to get an AI response. Please try again.")
            );
        }
    }
}
