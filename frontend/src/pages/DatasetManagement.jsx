
import { useEffect, useRef, useState } from "react";

import {
  Upload,
  FileSpreadsheet,
  FileText,
  X,
  FolderOpen,
  ShieldCheck,
  Info,
  CheckCircle2,
  RefreshCw,
  Database,
  Clock,
  HardDrive
} from "lucide-react";

import {
  uploadDataset,
  getAllDatasets
} from "../service/api";

export default function DatasetManagement() {
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [datasets, setDatasets] = useState([]);

  const [error, setError] = useState("");
  const [listError, setListError] = useState("");
  const [success, setSuccess] = useState("");

  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  const allowedExtensions = [".csv", ".xlsx", ".xls"];

  // Load datasets from PostgreSQL through Spring Boot
  async function loadDatasets() {
    try {
      setListError("");

      const data = await getAllDatasets();

      setDatasets(Array.isArray(data) ? data : []);

    } catch (err) {
      console.error("Dataset loading error:", err);

      setListError(
        "Unable to load datasets. Please check whether the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  // Restore uploaded datasets whenever the page opens
  useEffect(() => {
    loadDatasets();
  }, []);

  // Validate selected file
  function handleFile(file) {
    if (!file) return;

    setError("");
    setSuccess("");

    const extension =
      "." + file.name.split(".").pop().toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      setError("Please select a CSV, XLSX or XLS file.");
      setSelectedFile(null);
      return;
    }

    if (file.size === 0) {
      setError("The selected file is empty.");
      setSelectedFile(null);
      return;
    }

    if (file.size > 150 * 1024 * 1024) {
      setError("File size cannot exceed 150 MB.");
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  }

  // Handle drag and drop
  function handleDrop(event) {
    event.preventDefault();

    const file = event.dataTransfer.files[0];

    handleFile(file);
  }

  // Format file size
  function formatFileSize(bytes) {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  // Format upload date
  function formatDate(date) {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString();
  }

  // Clear selected file
  function clearFile() {
    setSelectedFile(null);
    setError("");
    setSuccess("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // Upload file to Spring Boot backend
  async function handleUpload() {
    if (!selectedFile || uploading) return;

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      const uploadedDataset = await uploadDataset(selectedFile);

      setSuccess(
        `${uploadedDataset.originalName} uploaded successfully!`
      );

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      // Refresh dataset list from backend
      await loadDatasets();

    } catch (err) {
      console.error("Upload error:", err);

      const message = err.response?.data;

      setError(
        typeof message === "string"
          ? message
          : "Upload failed. Please check your backend connection and try again."
      );

    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="dataset-page">

      {/* Page Heading */}
      <div className="dataset-page-heading">
        <div>
          <p className="page-eyebrow">WORKSPACE / DATASETS</p>

          <h1>Dataset Management</h1>

          <p>
            Upload and manage survey datasets for quality assessment
            and intelligent preprocessing.
          </p>
        </div>
      </div>

      {/* Upload Section */}
      <div className="upload-section">

        <div className="upload-section-heading">
          <div>
            <h2>Upload New Dataset</h2>
            <p>Select a survey dataset from your computer.</p>
          </div>

          <span className="upload-step">STEP 01</span>
        </div>

        {/* Dropzone */}
        <div
          className={`upload-dropzone ${
            selectedFile ? "has-file" : ""
          }`}
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              fileInputRef.current?.click();
            }
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            hidden
            onChange={(event) =>
              handleFile(event.target.files[0])
            }
          />

          {selectedFile ? (
            <>
              <div className="upload-main-icon selected">
                <FileSpreadsheet size={28} />
              </div>

              <h3>Dataset selected</h3>

              <p>Click to choose a different file.</p>
            </>
          ) : (
            <>
              <div className="upload-main-icon">
                <Upload size={27} />
              </div>

              <h3>Drag and drop your dataset here</h3>

              <p>
                or click to browse files from your computer
              </p>

              <button
                type="button"
                className="browse-button"
                onClick={(event) => {
                  event.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                <FolderOpen size={16} />
                Browse Files
              </button>
            </>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="upload-error">
            <Info size={16} />
            {error}
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="upload-success">
            <CheckCircle2 size={17} />
            {success}
          </div>
        )}

        {/* Selected File */}
        {selectedFile && (
          <div className="selected-file-card">

            <div className="selected-file-icon">
              {selectedFile.name.toLowerCase().endsWith(".csv") ? (
                <FileText size={22} />
              ) : (
                <FileSpreadsheet size={22} />
              )}
            </div>

            <div className="selected-file-details">
              <strong>{selectedFile.name}</strong>
              <span>{formatFileSize(selectedFile.size)}</span>
            </div>

            <button
              type="button"
              className="remove-file-button"
              aria-label="Remove selected file"
              disabled={uploading}
              onClick={clearFile}
            >
              <X size={17} />
            </button>

          </div>
        )}

        {/* Supported Formats */}
        <div className="upload-information">
          <Info size={16} />

          <div>
            <strong>Supported formats</strong>
            <p>CSV, XLSX and XLS files are supported.</p>
          </div>
        </div>

        {/* Security Note */}
        <div className="upload-security-note">
          <ShieldCheck size={17} />

          Original datasets will be preserved. Approved corrections
          will be saved as separate copies.
        </div>

        {/* Upload Actions */}
        <div className="upload-actions">

          <button
            className="secondary-button"
            onClick={clearFile}
            disabled={!selectedFile || uploading}
          >
            Clear
          </button>

          <button
            className="primary-button"
            disabled={!selectedFile || uploading}
            onClick={handleUpload}
          >
            {uploading ? (
              <>
                <RefreshCw size={16} className="spinning" />
                Uploading...
              </>
            ) : (
              <>
                <Upload size={16} />
                Upload Dataset
              </>
            )}
          </button>

        </div>
      </div>

      {/* Dataset List */}
      <div className="dataset-list-section">

        <div className="dataset-list-heading">

          <div>
            <h2>Your Datasets</h2>
            <p>Datasets stored in your research workspace.</p>
          </div>

          <span className="dataset-count">
            {datasets.length}{" "}
            {datasets.length === 1 ? "dataset" : "datasets"}
          </span>

        </div>

        {/* Loading */}
        {loading && (
          <div className="dataset-list-empty">
            <RefreshCw size={25} className="spinning" />
            <h3>Loading datasets...</h3>
          </div>
        )}

        {/* Backend Error */}
        {!loading && listError && (
          <div className="dataset-list-empty">

            <Info size={26} />

            <h3>Unable to retrieve datasets</h3>

            <p>{listError}</p>

            <button
              className="secondary-button"
              onClick={loadDatasets}
            >
              <RefreshCw size={15} />
              Try Again
            </button>

          </div>
        )}

        {/* Empty State */}
        {!loading &&
          !listError &&
          datasets.length === 0 && (
            <div className="dataset-list-empty">

              <div className="dataset-empty-icon">
                <FolderOpen size={26} />
              </div>

              <h3>No datasets uploaded yet</h3>

              <p>
                Your uploaded survey datasets will appear here.
                Start by selecting a CSV or Excel file above.
              </p>

            </div>
          )}

        {/* Uploaded Dataset Cards */}
        {!loading && !listError && datasets.length > 0 && (
          <div className="dataset-cards">

            {datasets.map((dataset) => (
              <div
                className="dataset-item-card"
                key={dataset.id}
              >

                <div className="dataset-item-icon">
                  <FileSpreadsheet size={24} />
                </div>

                <div className="dataset-item-details">

                  <h3>{dataset.originalName}</h3>

                  <div className="dataset-item-metadata">

                    <span>
                      <Database size={14} />
                      {dataset.fileType}
                    </span>

                    <span>
                      <HardDrive size={14} />
                      {formatFileSize(dataset.fileSize)}
                    </span>

                    <span>
                      <Clock size={14} />
                      {formatDate(dataset.uploadedAt)}
                    </span>

                  </div>

                </div>

                <span className="dataset-status">
                  <CheckCircle2 size={14} />
                  Uploaded
                </span>

              </div>
            ))}

          </div>
        )}

      </div>
    </div>
  );
}
