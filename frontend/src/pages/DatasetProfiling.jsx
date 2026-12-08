
import { useEffect, useState } from "react";
import {
  Database,
  Table2,
  Rows3,
  Columns3,
  AlertTriangle,
  Copy,
  RefreshCw,
  BarChart3,
  Search
} from "lucide-react";

import {
  getAllDatasets,
  getDatasetProfile
} from "../service/api";

export default function DatasetProfiling({
  selectedDatasetId,
  onDatasetSelect
}) {
  const [datasets, setDatasets] = useState([]);
  const [selectedId, setSelectedId] = useState(selectedDatasetId || "");
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDatasets();
  }, []);

  useEffect(() => {
    setSelectedId(selectedDatasetId || "");
  }, [selectedDatasetId]);

  async function loadDatasets() {
    try {
      setError("");

      const data = await getAllDatasets();
      setDatasets(data);

      if (selectedDatasetId) {
        const exists = data.some(
          dataset => String(dataset.id) === String(selectedDatasetId)
        );

        if (exists) {
          setSelectedId(selectedDatasetId);
          return;
        }
      }

      if (data.length > 0) {
        const firstId = String(data[0].id);

        setSelectedId(firstId);
        onDatasetSelect?.(firstId);
      }
    } catch (err) {
      setError("Unable to load datasets. Check your backend connection.");
    }
  }

  async function handleProfile(id = selectedId) {
    if (!id) {
      setError("Please upload a dataset first.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setProfile(null);

      onDatasetSelect?.(id);

      const result = await getDatasetProfile(id);
      setProfile(result);
    } catch (err) {
      setError(
        typeof err.response?.data === "string"
          ? err.response.data
          : "Unable to profile this dataset."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleDatasetChange(event) {
    const id = event.target.value;

    setSelectedId(id);
    setProfile(null);
    setError("");

    onDatasetSelect?.(id);
  }

  return (
    <div className="profiling-page">
      <div className="dataset-page-heading">
        <div>
          <p className="page-eyebrow">WORKSPACE / DATA PROFILING</p>
          <h1>Dataset Profiling</h1>
          <p>
            Explore dataset structure, missing values, duplicates
            and column-level statistics.
          </p>
        </div>
      </div>

      <div className="profiling-selector">
        <div>
          <label htmlFor="dataset-select">Select Dataset</label>

          <select
            id="dataset-select"
            value={selectedId}
            onChange={handleDatasetChange}
          >
            <option value="">Choose a dataset</option>

            {datasets.map((dataset) => (
              <option key={dataset.id} value={dataset.id}>
                {dataset.originalName}
              </option>
            ))}
          </select>
        </div>

        <button
          className="primary-button"
          onClick={() => handleProfile()}
          disabled={!selectedId || loading}
        >
          <Search size={16} />
          {loading ? "Profiling..." : "Generate Profile"}
        </button>
      </div>

      {error && (
        <div className="upload-error">
          <AlertTriangle size={16} />
          {error}
        </div>
      )}

      {loading && (
        <div className="profiling-empty">
          <RefreshCw size={26} />
          <p>Analyzing your dataset. Please wait...</p>
        </div>
      )}

      {!loading && !profile && !error && (
        <div className="profiling-empty">
          <Database size={34} />
          <h3>Ready to profile your dataset</h3>
          <p>
            Select an uploaded dataset and generate its profile
            to view detailed quality statistics.
          </p>
        </div>
      )}

      {profile && (
        <>
          <div className="profiling-result-heading">
            <div>
              <h2>{profile.datasetName}</h2>
              <p>Dataset profiling results</p>
            </div>
          </div>

          <div className="profiling-stat-grid">
            <div className="profiling-stat-card">
              <Rows3 size={22} />
              <span>Total Rows</span>
              <strong>
                {Number(profile.totalRows).toLocaleString("en-IN")}
              </strong>
            </div>

            <div className="profiling-stat-card">
              <Columns3 size={22} />
              <span>Total Columns</span>
              <strong>{profile.totalColumns}</strong>
            </div>

            <div className="profiling-stat-card">
              <AlertTriangle size={22} />
              <span>Missing Values</span>
              <strong>
                {Number(profile.totalMissingValues).toLocaleString("en-IN")}
              </strong>
            </div>

            <div className="profiling-stat-card">
              <Copy size={22} />
              <span>Duplicate Rows</span>
              <strong>
                {Number(profile.duplicateRows).toLocaleString("en-IN")}
              </strong>
            </div>
          </div>

          <div className="profiling-table-section">
            <div className="profiling-table-heading">
              <div>
                <h2>Column Analysis</h2>
                <p>Detailed statistics for each dataset column.</p>
              </div>
              <BarChart3 size={22} />
            </div>

            <div className="profiling-table-wrapper">
              <table className="profiling-table">
                <thead>
                  <tr>
                    <th>Column</th>
                    <th>Data Type</th>
                    <th>Missing</th>
                    <th>Missing %</th>
                    <th>Unique</th>
                    <th>Mean</th>
                    <th>Minimum</th>
                    <th>Maximum</th>
                  </tr>
                </thead>

                <tbody>
                  {profile.columnProfiles.map((column, index) => (
                    <tr key={`${column.columnName}-${index}`}>
                      <td>{column.columnName}</td>
                      <td>{column.dataType}</td>
                      <td>{column.missingValues}</td>
                      <td>{column.missingPercentage}%</td>
                      <td>{column.uniqueValues}</td>
                      <td>{column.mean ?? "—"}</td>
                      <td>{column.minimum ?? "—"}</td>
                      <td>{column.maximum ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
