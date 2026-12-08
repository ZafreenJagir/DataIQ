
package com.dataiq.Backend.service;

import com.dataiq.Backend.entity.Dataset;
import com.dataiq.Backend.repository.DatasetRepository;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;

import org.apache.poi.ss.usermodel.*;

import org.springframework.stereotype.Service;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

@Service
public class DatasetProfilingService {

    private final DatasetRepository datasetRepository;

    private final Path storageDirectory =
            Path.of("dataiq-storage", "originals")
                    .toAbsolutePath()
                    .normalize();

    public DatasetProfilingService(DatasetRepository datasetRepository) {
        this.datasetRepository = datasetRepository;
    }

    public Map<String, Object> profileDataset(String datasetId)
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
                    "Original dataset file could not be found."
            );
        }

        List<List<String>> rows = new ArrayList<>();
        List<String> headers = new ArrayList<>();

        if ("CSV".equalsIgnoreCase(dataset.getFileType())) {
            readCsv(filePath, headers, rows);
        } else {
            readExcel(filePath, headers, rows);
        }

        return calculateProfile(dataset, headers, rows);
    }

    private void readCsv(
            Path filePath,
            List<String> headers,
            List<List<String>> rows) throws IOException {

        try (
            Reader reader = Files.newBufferedReader(
                    filePath, StandardCharsets.UTF_8);

            CSVParser parser = CSVFormat.DEFAULT.builder()
                    .setHeader()
                    .setSkipHeaderRecord(true)
                    .build()
                    .parse(reader)
        ) {

            headers.addAll(parser.getHeaderNames());

            for (CSVRecord record : parser) {
                List<String> row = new ArrayList<>();

                for (int i = 0; i < headers.size(); i++) {
                    row.add(record.get(i).trim());
                }

                rows.add(row);
            }
        }

        if (!headers.isEmpty()) {
            headers.set(
                    0,
                    headers.get(0).replace("\uFEFF", "").trim()
            );
        }
    }

    private void readExcel(
            Path filePath,
            List<String> headers,
            List<List<String>> rows) throws Exception {

        try (Workbook workbook = WorkbookFactory.create(filePath.toFile())) {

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
                        headerRow.getCell(i)
                ).trim();

                headers.add(
                        header.isEmpty() ? "Column " + (i + 1) : header
                );
            }

            for (int rowIndex = sheet.getFirstRowNum() + 1;
                 rowIndex <= sheet.getLastRowNum();
                 rowIndex++) {

                Row excelRow = sheet.getRow(rowIndex);
                List<String> row = new ArrayList<>();

                for (int columnIndex = 0;
                     columnIndex < columnCount;
                     columnIndex++) {

                    String value = "";

                    if (excelRow != null) {
                        value = formatter.formatCellValue(
                                excelRow.getCell(columnIndex)
                        ).trim();
                    }

                    row.add(value);
                }

                rows.add(row);
            }
        }
    }

    // Identifies columns that contain identifiers rather than measurements.
    private boolean isIdentifierColumn(String columnName) {

        String name = columnName
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]", "");

        String[] identifierKeywords = {
                "id",
                "identifier",
                "registernumber",
                "registrationnumber",
                "registernumber",
                "studentnumber",
                "studentid",
                "employeeid",
                "employeenumber",
                "phone",
                "phonenumber",
                "mobilenumber",
                "contactnumber",
                "aadhaar",
                "aadharnumber",
                "passport",
                "email",
                "emailid",
                "rollnumber",
                "rollno",
                "admissionnumber",
                "applicationnumber"
        };

        for (String keyword : identifierKeywords) {
            if (name.equals(keyword)
                    || name.endsWith(keyword)
                    || name.startsWith(keyword)) {
                return true;
            }
        }

        return false;
    }

    private Map<String, Object> calculateProfile(
            Dataset dataset,
            List<String> headers,
            List<List<String>> rows) {

        int rowCount = rows.size();
        int columnCount = headers.size();

        int totalMissing = 0;
        int duplicateRows = 0;

        Set<List<String>> uniqueRows = new HashSet<>();

        List<Map<String, Object>> columnProfiles = new ArrayList<>();

        for (int columnIndex = 0;
             columnIndex < columnCount;
             columnIndex++) {

            String columnName = headers.get(columnIndex);

            int missingCount = 0;
            int numericCount = 0;
            boolean allValuesNumeric = true;

            double sum = 0;
            double min = Double.MAX_VALUE;
            double max = -Double.MAX_VALUE;

            Set<String> uniqueValues = new HashSet<>();

            for (List<String> row : rows) {

                String value = columnIndex < row.size()
                        ? row.get(columnIndex)
                        : "";

                if (value == null || value.trim().isEmpty()) {
                    missingCount++;
                    continue;
                }

                value = value.trim();
                uniqueValues.add(value);

                try {
                    double number = Double.parseDouble(value);

                    if (Double.isFinite(number)) {
                        numericCount++;
                        sum += number;
                        min = Math.min(min, number);
                        max = Math.max(max, number);
                    } else {
                        allValuesNumeric = false;
                    }

                } catch (NumberFormatException exception) {
                    allValuesNumeric = false;
                }
            }

            totalMissing += missingCount;

            boolean identifier = isIdentifierColumn(columnName);

            String dataType;

            if (uniqueValues.isEmpty()) {
                dataType = "Empty";
            } else if (identifier) {
                dataType = "Identifier";
            } else if (allValuesNumeric && numericCount > 0) {
                dataType = "Numeric";
            } else {
                dataType = "Text / Categorical";
            }

            Map<String, Object> profile = new LinkedHashMap<>();

            profile.put("columnName", columnName);
            profile.put("dataType", dataType);
            profile.put("missingValues", missingCount);

            profile.put("missingPercentage",
                    rowCount == 0 ? 0 :
                    round((missingCount * 100.0) / rowCount));

            profile.put("uniqueValues", uniqueValues.size());

            // Statistics are calculated only for genuine numeric columns.
            if ("Numeric".equals(dataType)) {
                profile.put("mean", round(sum / numericCount));
                profile.put("minimum", min);
                profile.put("maximum", max);
            } else {
                profile.put("mean", null);
                profile.put("minimum", null);
                profile.put("maximum", null);
            }

            columnProfiles.add(profile);
        }

        for (List<String> row : rows) {
            List<String> rowKey = new ArrayList<>(row);

            if (!uniqueRows.add(rowKey)) {
                duplicateRows++;
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("datasetId", dataset.getId());
        result.put("datasetName", dataset.getOriginalName());
        result.put("totalRows", rowCount);
        result.put("totalColumns", columnCount);
        result.put("totalMissingValues", totalMissing);
        result.put("duplicateRows", duplicateRows);
        result.put("columnProfiles", columnProfiles);

        return result;
    }

    private double round(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
