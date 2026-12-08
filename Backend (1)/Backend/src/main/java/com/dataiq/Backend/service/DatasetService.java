
package com.dataiq.Backend.service;

import com.dataiq.Backend.entity.Dataset;
import com.dataiq.Backend.repository.DatasetRepository;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class DatasetService {

    private final DatasetRepository datasetRepository;

    private final Path storageDirectory =
            Path.of("dataiq-storage", "originals")
                    .toAbsolutePath()
                    .normalize();

    private static final Set<String> ALLOWED_EXTENSIONS =
            Set.of("csv", "xlsx", "xls");

    public DatasetService(DatasetRepository datasetRepository) {
        this.datasetRepository = datasetRepository;
    }

    // Upload a new dataset
    public Dataset uploadDataset(MultipartFile file) throws IOException {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please select a valid file."
            );
        }

        String originalName = file.getOriginalFilename();

        if (originalName == null || originalName.isBlank()) {
            throw new IllegalArgumentException("Invalid filename.");
        }

        int dotIndex = originalName.lastIndexOf(".");

        if (dotIndex < 0 || dotIndex == originalName.length() - 1) {
            throw new IllegalArgumentException(
                    "File extension is missing."
            );
        }

        String extension = originalName.substring(dotIndex + 1)
                .toLowerCase(Locale.ROOT);

        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException(
                    "Only CSV, XLSX and XLS files are supported."
            );
        }

        Files.createDirectories(storageDirectory);

        String storedName = UUID.randomUUID() + "." + extension;

        Path destination = storageDirectory.resolve(storedName)
                .normalize();

        if (!destination.startsWith(storageDirectory)) {
            throw new IllegalArgumentException("Invalid file path.");
        }

        Files.copy(
                file.getInputStream(),
                destination,
                StandardCopyOption.REPLACE_EXISTING
        );

        try {
            Dataset dataset = new Dataset();

            dataset.setOriginalName(originalName);
            dataset.setStoredName(storedName);
            dataset.setFileType(extension.toUpperCase(Locale.ROOT));
            dataset.setFileSize(file.getSize());

            return datasetRepository.save(dataset);

        } catch (RuntimeException exception) {

            Files.deleteIfExists(destination);

            throw exception;
        }
    }

    // Retrieve all uploaded datasets
    public java.util.List<Dataset> getAllDatasets() {
        return datasetRepository.findAll();
    }

    // Download original dataset
    public Resource downloadOriginalDataset(String datasetId)
            throws IOException {

        Dataset dataset = datasetRepository.findById(datasetId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Dataset not found."
                        )
                );

        Path filePath = storageDirectory
                .resolve(dataset.getStoredName())
                .normalize();

        if (!filePath.startsWith(storageDirectory)) {
            throw new IllegalArgumentException(
                    "Invalid file path."
            );
        }

        Resource resource = new UrlResource(filePath.toUri());

        if (!resource.exists() || !resource.isReadable()) {
            throw new IOException(
                    "Dataset file is not available."
            );
        }

        return resource;
    }
}
