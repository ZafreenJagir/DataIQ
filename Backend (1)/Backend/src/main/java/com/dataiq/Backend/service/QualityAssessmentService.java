
package com.dataiq.Backend.service;

import com.dataiq.Backend.entity.Dataset;
import com.dataiq.Backend.entity.QualityAssessment;
import com.dataiq.Backend.entity.QualityIssue;

import com.dataiq.Backend.repository.DatasetRepository;
import com.dataiq.Backend.repository.QualityAssessmentRepository;
import com.dataiq.Backend.repository.QualityIssueRepository;

import org.apache.commons.csv.*;
import org.apache.poi.ss.usermodel.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

@Service
public class QualityAssessmentService {

    private final DatasetRepository datasetRepository;
    private final QualityAssessmentRepository assessmentRepository;
    private final QualityIssueRepository issueRepository;

    private final Path storageDirectory =
            Path.of("dataiq-storage", "originals")
                    .toAbsolutePath()
                    .normalize();

    private static final int ISSUE_DETAILS_LIMIT = 5000;

    public QualityAssessmentService(
            DatasetRepository datasetRepository,
            QualityAssessmentRepository assessmentRepository,
            QualityIssueRepository issueRepository) {

        this.datasetRepository = datasetRepository;
        this.assessmentRepository = assessmentRepository;
        this.issueRepository = issueRepository;
    }

    @Transactional
    public Map<String, Object> assessDataset(String datasetId)
            throws Exception {

        Dataset dataset = datasetRepository.findById(datasetId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Dataset not found."));

        Path filePath = storageDirectory
                .resolve(dataset.getStoredName())
                .normalize();

        if (!filePath.startsWith(storageDirectory)
                || !Files.exists(filePath)) {

            throw new FileNotFoundException(
                    "Original dataset file could not be found.");
        }

        List<String> headers = new ArrayList<>();
        List<List<String>> rows = new ArrayList<>();

        if ("CSV".equalsIgnoreCase(dataset.getFileType())) {
            readCsv(filePath, headers, rows);
        } else {
            readExcel(filePath, headers, rows);
        }

        long missing = countMissingValues(headers, rows);
        long duplicates = countDuplicateRows(rows);
        long invalid = countInvalidValues(headers, rows);
        long inconsistent = countInconsistentValues(headers, rows);
        long outliers = countOutliers(headers, rows);
        long typeMismatch = countTypeMismatches(headers, rows);

        long totalIssues = missing + duplicates + invalid
                + inconsistent + outliers + typeMismatch;

        Map<String, Object> issueReport =
                collectIssueDetails(headers, rows);

        QualityAssessment assessment = new QualityAssessment();

        assessment.setDataset(dataset);
        assessment.setMissingValues(missing);
        assessment.setDuplicateRows(duplicates);
        assessment.setInvalidValues(invalid);
        assessment.setInconsistentValues(inconsistent);
        assessment.setOutliers(outliers);
        assessment.setTypeMismatch(typeMismatch);
        assessment.setTotalIssues(totalIssues);

        QualityAssessment saved =
                assessmentRepository.save(assessment);

        // Save issue details permanently in PostgreSQL.
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> issueList =
                (List<Map<String, Object>>) issueReport.get("issues");

        List<QualityIssue> qualityIssues = new ArrayList<>();

        for (Map<String, Object> issueData : issueList) {

            QualityIssue qualityIssue = new QualityIssue();

            qualityIssue.setAssessment(saved);

            qualityIssue.setRowNumber(
                    (Integer) issueData.get("rowNumber"));

            qualityIssue.setColumnName(
                    (String) issueData.get("column"));

            qualityIssue.setOriginalValue(
                    (String) issueData.get("originalValue"));

            qualityIssue.setIssueType(
                    (String) issueData.get("issueType"));

            qualityIssue.setExplanation(
                    (String) issueData.get("explanation"));

            qualityIssues.add(qualityIssue);
        }

        if (!qualityIssues.isEmpty()) {
            issueRepository.saveAll(qualityIssues);
        }

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("assessmentId", saved.getId());
        result.put("datasetId", dataset.getId());
        result.put("datasetName", dataset.getOriginalName());
        result.put("totalRows", rows.size());
        result.put("totalColumns", headers.size());

        result.put("totalIssues", totalIssues);
        result.put("missingValues", missing);
        result.put("duplicateRows", duplicates);
        result.put("invalidValues", invalid);
        result.put("inconsistentValues", inconsistent);
        result.put("outliers", outliers);
        result.put("typeMismatch", typeMismatch);

        result.put("assessedAt", saved.getAssessedAt());

        result.put("issues", issueList);
        result.put("issueDetailsTotal", issueReport.get("total"));
        result.put("issueDetailsLimit", ISSUE_DETAILS_LIMIT);

        result.put("issueDetailsTruncated",
                (long) issueReport.get("total") > ISSUE_DETAILS_LIMIT);

        return result;
    }

    // CSV READING

    private void readCsv(
            Path path,
            List<String> headers,
            List<List<String>> rows) throws IOException {

        try (
                Reader reader = Files.newBufferedReader(
                        path, StandardCharsets.UTF_8);

                CSVParser parser = CSVFormat.DEFAULT.builder()
                        .setHeader()
                        .setSkipHeaderRecord(true)
                        .build()
                        .parse(reader)
        ) {

            headers.addAll(parser.getHeaderNames());

            if (!headers.isEmpty()) {
                headers.set(0,
                        headers.get(0).replace("\uFEFF", "").trim());
            }

            for (CSVRecord record : parser) {

                List<String> row = new ArrayList<>();

                for (int i = 0; i < headers.size(); i++) {
                    row.add(record.get(i).trim());
                }

                rows.add(row);
            }
        }
    }

    // EXCEL READING

    private void readExcel(
            Path path,
            List<String> headers,
            List<List<String>> rows) throws Exception {

        try (Workbook workbook = WorkbookFactory.create(path.toFile())) {

            Sheet sheet = workbook.getSheetAt(0);

            if (sheet.getPhysicalNumberOfRows() == 0) {
                return;
            }

            DataFormatter formatter = new DataFormatter();

            Row headerRow = sheet.getRow(sheet.getFirstRowNum());

            if (headerRow == null) {
                return;
            }

            int columnCount = headerRow.getLastCellNum();

            if (columnCount < 0) {
                return;
            }

            for (int i = 0; i < columnCount; i++) {

                String header = formatter.formatCellValue(
                        headerRow.getCell(i)).trim();

                headers.add(header.isEmpty()
                        ? "Column " + (i + 1) : header);
            }

            for (int r = sheet.getFirstRowNum() + 1;
                 r <= sheet.getLastRowNum(); r++) {

                Row excelRow = sheet.getRow(r);

                List<String> row = new ArrayList<>();

                for (int c = 0; c < columnCount; c++) {

                    String value = excelRow == null ? "" :
                            formatter.formatCellValue(
                                    excelRow.getCell(c)).trim();

                    row.add(value);
                }

                rows.add(row);
            }
        }
    }

    // MISSING VALUES

    private long countMissingValues(
            List<String> headers,
            List<List<String>> rows) {

        long count = 0;

        for (List<String> row : rows) {
            for (int c = 0; c < headers.size(); c++) {

                String value = c < row.size() ? row.get(c) : "";

                if (value == null || value.trim().isEmpty()) {
                    count++;
                }
            }
        }

        return count;
    }

    // DUPLICATE ROWS

    private long countDuplicateRows(List<List<String>> rows) {

        Set<List<String>> uniqueRows = new HashSet<>();

        long duplicates = 0;

        for (List<String> row : rows) {

            List<String> normalized = new ArrayList<>();

            for (String value : row) {
                normalized.add(value == null ? "" : value.trim());
            }

            if (!uniqueRows.add(normalized)) {
                duplicates++;
            }
        }

        return duplicates;
    }

    // INVALID VALUES

    private long countInvalidValues(
            List<String> headers,
            List<List<String>> rows) {

        long count = 0;

        for (int c = 0; c < headers.size(); c++) {

            String name = normalize(headers.get(c));

            for (List<String> row : rows) {

                String value = getValue(row, c);

                if (value.isEmpty()) {
                    continue;
                }

                try {

                    double number = Double.parseDouble(value);

                    if (!Double.isFinite(number)) {
                        count++;
                        continue;
                    }

                    if (name.contains("age")
                            && (number < 0 || number > 120)) {
                        count++;
                    } else if (name.contains("percentage")
                            && (number < 0 || number > 100)) {
                        count++;
                    }

                } catch (NumberFormatException ignored) {
                }
            }
        }

        return count;
    }

    // INCONSISTENT VALUES

    private long countInconsistentValues(
            List<String> headers,
            List<List<String>> rows) {

        long count = 0;

        for (int c = 0; c < headers.size(); c++) {

            Map<String, Set<String>> variations = new HashMap<>();

            for (List<String> row : rows) {

                String value = getValue(row, c);

                if (value.isEmpty()) {
                    continue;
                }

                String canonical = value.trim()
                        .toLowerCase(Locale.ROOT)
                        .replaceAll("\\s+", " ");

                variations.computeIfAbsent(
                        canonical, key -> new HashSet<>()
                ).add(value.trim());
            }

            for (Set<String> variants : variations.values()) {
                if (variants.size() > 1) {
                    count += variants.size() - 1;
                }
            }
        }

        return count;
    }

    // OUTLIERS

    private long countOutliers(
            List<String> headers,
            List<List<String>> rows) {

        long count = 0;

        for (int c = 0; c < headers.size(); c++) {

            if (isIdentifier(headers.get(c))) {
                continue;
            }

            List<Double> numbers = new ArrayList<>();

            for (List<String> row : rows) {

                String value = getValue(row, c);

                if (value.isEmpty()) {
                    continue;
                }

                try {
                    double number = Double.parseDouble(value);

                    if (Double.isFinite(number)) {
                        numbers.add(number);
                    }

                } catch (NumberFormatException ignored) {
                }
            }

            if (numbers.size() < 4) {
                continue;
            }

            Collections.sort(numbers);

            double q1 = percentile(numbers, 0.25);
            double q3 = percentile(numbers, 0.75);

            double iqr = q3 - q1;

            double lowerBound = q1 - 1.5 * iqr;
            double upperBound = q3 + 1.5 * iqr;

            for (double number : numbers) {
                if (number < lowerBound || number > upperBound) {
                    count++;
                }
            }
        }

        return count;
    }

    // TYPE MISMATCH

    private long countTypeMismatches(
            List<String> headers,
            List<List<String>> rows) {

        long count = 0;

        for (int c = 0; c < headers.size(); c++) {

            if (!isNumericCandidate(headers.get(c))
                    || isIdentifier(headers.get(c))) {
                continue;
            }

            int numericCount = 0;
            int nonNumericCount = 0;

            for (List<String> row : rows) {

                String value = getValue(row, c);

                if (value.isEmpty()) {
                    continue;
                }

                try {

                    double number = Double.parseDouble(value);

                    if (Double.isFinite(number)) {
                        numericCount++;
                    } else {
                        nonNumericCount++;
                    }

                } catch (NumberFormatException exception) {
                    nonNumericCount++;
                }
            }

            if (numericCount > 0 && numericCount >= nonNumericCount) {
                count += nonNumericCount;
            }
        }

        return count;
    }

    // ISSUE DETAILS

    private Map<String, Object> collectIssueDetails(
            List<String> headers,
            List<List<String>> rows) {

        List<Map<String, Object>> issues = new ArrayList<>();
        long[] total = {0};

        // Missing, invalid and type mismatch values.
        for (int c = 0; c < headers.size(); c++) {

            String column = headers.get(c);
            String normalizedName = normalize(column);

            for (int r = 0; r < rows.size(); r++) {

                String value = getValue(rows.get(r), c);
                int rowNumber = r + 2;

                if (value.isEmpty()) {

                    addIssue(
                            issues, total, rowNumber, column, value,
                            "Missing Value", "This cell is empty."
                    );

                    continue;
                }

                boolean numericCandidate =
                        isNumericCandidate(column)
                                && !isIdentifier(column);

                try {

                    double number = Double.parseDouble(value);

                    if (!Double.isFinite(number)) {

                        addIssue(
                                issues, total, rowNumber, column, value,
                                "Invalid Value",
                                "The numeric value is not finite."
                        );

                        continue;
                    }

                    if (normalizedName.contains("age")
                            && (number < 0 || number > 120)) {

                        addIssue(
                                issues, total, rowNumber, column, value,
                                "Invalid Value",
                                "Age must be between 0 and 120."
                        );
                    }

                    if (normalizedName.contains("percentage")
                            && (number < 0 || number > 100)) {

                        addIssue(
                                issues, total, rowNumber, column, value,
                                "Invalid Value",
                                "Percentage must be between 0 and 100."
                        );
                    }

                } catch (NumberFormatException exception) {

                    if (numericCandidate) {

                        addIssue(
                                issues, total, rowNumber, column, value,
                                "Type Mismatch",
                                "This column is expected to contain numeric values."
                        );
                    }
                }
            }
        }

        // Duplicate rows.
        Map<List<String>, Integer> firstOccurrence = new HashMap<>();

        for (int r = 0; r < rows.size(); r++) {

            List<String> normalizedRow = new ArrayList<>();

            for (String value : rows.get(r)) {
                normalizedRow.add(value == null ? "" : value.trim());
            }

            if (firstOccurrence.containsKey(normalizedRow)) {

                String rowValue = String.join(", ", rows.get(r));

                addIssue(
                        issues, total, r + 2, "Entire Row", rowValue,
                        "Duplicate Row",
                        "This row duplicates row "
                                + (firstOccurrence.get(normalizedRow) + 2) + "."
                );

            } else {
                firstOccurrence.put(normalizedRow, r);
            }
        }

        // Inconsistent values.
        for (int c = 0; c < headers.size(); c++) {

            Map<String, String> firstVariant = new HashMap<>();

            for (int r = 0; r < rows.size(); r++) {

                String value = getValue(rows.get(r), c);

                if (value.isEmpty()) {
                    continue;
                }

                String canonical = value
                        .toLowerCase(Locale.ROOT)
                        .replaceAll("\\s+", " ")
                        .trim();

                if (firstVariant.containsKey(canonical)) {

                    String original = firstVariant.get(canonical);

                    if (!original.equals(value)) {

                        addIssue(
                                issues, total, r + 2, headers.get(c),
                                value, "Inconsistent Value",
                                "This value differs in formatting or capitalization from another value: "
                                        + original
                        );
                    }

                } else {
                    firstVariant.put(canonical, value);
                }
            }
        }

        // Outliers using IQR.
        for (int c = 0; c < headers.size(); c++) {

            if (isIdentifier(headers.get(c))) {
                continue;
            }

            List<Double> numbers = new ArrayList<>();
            List<Integer> rowNumbers = new ArrayList<>();

            for (int r = 0; r < rows.size(); r++) {

                String value = getValue(rows.get(r), c);

                if (value.isEmpty()) {
                    continue;
                }

                try {

                    double number = Double.parseDouble(value);

                    if (Double.isFinite(number)) {
                        numbers.add(number);
                        rowNumbers.add(r + 2);
                    }

                } catch (NumberFormatException ignored) {
                }
            }

            if (numbers.size() < 4) {
                continue;
            }

            List<Double> sorted = new ArrayList<>(numbers);
            Collections.sort(sorted);

            double q1 = percentile(sorted, 0.25);
            double q3 = percentile(sorted, 0.75);

            double iqr = q3 - q1;

            double lower = q1 - 1.5 * iqr;
            double upper = q3 + 1.5 * iqr;

            for (int i = 0; i < numbers.size(); i++) {

                double number = numbers.get(i);

                if (number < lower || number > upper) {

                    addIssue(
                            issues, total, rowNumbers.get(i),
                            headers.get(c), String.valueOf(number),
                            "Outlier",
                            "This value falls outside the IQR-based range of "
                                    + lower + " to " + upper + "."
                    );
                }
            }
        }

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("issues", issues);
        report.put("total", total[0]);

        return report;
    }

    // ADD ISSUE AND APPLY RESPONSE LIMIT

    private void addIssue(
            List<Map<String, Object>> issues,
            long[] total,
            int rowNumber,
            String column,
            String value,
            String issueType,
            String explanation) {

        total[0]++;

        if (issues.size() >= ISSUE_DETAILS_LIMIT) {
            return;
        }

        Map<String, Object> issue = new LinkedHashMap<>();

        issue.put("rowNumber", rowNumber);
        issue.put("column", column);
        issue.put("originalValue", value);
        issue.put("issueType", issueType);
        issue.put("explanation", explanation);

        issues.add(issue);
    }

    // PERCENTILE

    private double percentile(
            List<Double> values,
            double percentile) {

        double position = percentile * (values.size() - 1);

        int lower = (int) Math.floor(position);
        int upper = (int) Math.ceil(position);

        if (lower == upper) {
            return values.get(lower);
        }

        double fraction = position - lower;

        return values.get(lower)
                + fraction * (values.get(upper) - values.get(lower));
    }

    // NUMERIC COLUMN DETECTION

    private boolean isNumericCandidate(String columnName) {

        String name = normalize(columnName);

        String[] keywords = {
                "age", "income", "salary", "price",
                "amount", "score", "marks", "rating",
                "percentage", "height", "weight",
                "quantity", "count", "duration", "year"
        };

        for (String keyword : keywords) {
            if (name.contains(keyword)) {
                return true;
            }
        }

        return false;
    }

    // IDENTIFIER COLUMN DETECTION

    private boolean isIdentifier(String columnName) {

        String name = normalize(columnName);

        String[] keywords = {
                "id", "identifier", "register",
                "registration", "studentnumber",
                "employee", "phone", "mobile",
                "contact", "aadhaar", "passport",
                "email", "rollnumber", "rollno",
                "admissionnumber", "applicationnumber"
        };

        for (String keyword : keywords) {
            if (name.contains(keyword)) {
                return true;
            }
        }

        return false;
    }

    // NORMALIZATION

    private String normalize(String value) {

        return value.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]", "");
    }

    // SAFE CELL VALUE

    private String getValue(
            List<String> row,
            int index) {

        if (index >= row.size() || row.get(index) == null) {
            return "";
        }

        return row.get(index).trim();
    }
}
