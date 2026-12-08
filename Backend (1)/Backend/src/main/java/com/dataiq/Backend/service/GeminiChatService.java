
package com.dataiq.Backend.service;

import com.google.genai.Client;
import com.google.genai.types.GenerateContentResponse;

import org.springframework.stereotype.Service;

@Service
public class GeminiChatService {

    private final Client geminiClient;

    // Updated Gemini model
    private static final String MODEL_NAME = "gemini-3.5-flash-lite";

    public GeminiChatService() {

        String apiKey = System.getenv("GEMINI_API_KEY");

        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException(
                "GEMINI_API_KEY environment variable is missing."
            );
        }

        this.geminiClient = Client.builder()
                .apiKey(apiKey)
                .build();
    }

    public String generateAnswer(String question, String datasetContext) {

        if (question == null || question.isBlank()) {
            throw new IllegalArgumentException(
                "Question cannot be empty."
            );
        }

        String prompt = """
            You are DataIQ, an intelligent survey data quality research assistant.

            Your role:
            1. Explain survey data quality issues in simple language.
            2. Help researchers understand missing values, duplicates,
               invalid values, inconsistent categories, outliers and type mismatches.
            3. Provide evidence-based explanations using the supplied dataset context.
            4. Suggest possible corrections, but never automatically modify data.
            5. Clearly distinguish actual dataset statistics from suggestions.

            Important rules:
            - Use only the supplied dataset context for dataset-specific facts.
            - Never invent statistics, column names or findings.
            - If information is unavailable, clearly say so.
            - Preserve the original dataset.
            - Recommend human review before applying corrections.
            - Explain technical concepts in simple language.
            - Never claim that a correction has been applied automatically.

            DATASET CONTEXT:
            %s

            USER QUESTION:
            %s

            Give a clear, helpful and structured answer.
            """.formatted(
                datasetContext == null || datasetContext.isBlank()
                    ? "No dataset context was provided."
                    : datasetContext,
                question
            );

        try {

            GenerateContentResponse response =
                    geminiClient.models.generateContent(
                        MODEL_NAME,
                        prompt,
                        null
                    );

            String answer = response.text();

            if (answer == null || answer.isBlank()) {
                return "Gemini could not generate an answer. Please try again.";
            }

            return answer;

        } catch (Exception e) {

            throw new RuntimeException(
                "Gemini AI request failed: " + e.getMessage(), e
            );
        }
    }
}
