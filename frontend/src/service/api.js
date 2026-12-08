
import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:8080/api"
});

// Upload a dataset
export const uploadDataset = async (file) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await API.post("/datasets/upload", formData);
  return response.data;
};

// Get all uploaded datasets
export const getAllDatasets = async () => {
  const response = await API.get("/datasets");
  return response.data;
};

// Profile a selected dataset
export const getDatasetProfile = async (datasetId) => {
  const response = await API.get(`/profiling/${datasetId}`);
  return response.data;
};

// Run quality assessment
export const runQualityAssessment = async (datasetId) => {
  const response = await API.post(`/quality-assessment/${datasetId}`);
  return response.data;
};

// Get quality assessment history
export const getQualityAssessmentHistory = async (datasetId) => {
  const response = await API.get(`/quality-assessment/${datasetId}`);
  return response.data;
};

// Get saved quality issues
export const getSavedIssues = async (datasetId) => {
  const response = await API.get(
    `/quality-assessment/${datasetId}/issues`
  );
  return response.data;
};

// Send AI assistant message
export const sendChatMessage = async (question, datasetId) => {
  const response = await API.post("/chat", {
    question,
    datasetId
  });
  return response.data;
};

// Generate AI recommendations
export const generateAIRecommendations = async (datasetId) => {
  const response = await API.post(
    `/recommendations/${datasetId}/generate`
  );
  return response.data;
};

// Get researcher review decisions
export const getReviewDecisions = async (datasetId) => {
  const response = await API.get(
    `/review-decisions/${datasetId}`
  );
  return response.data;
};

// Save researcher review decision
export const saveReviewDecision = async (datasetId, decisionData) => {
  const response = await API.post(
    `/review-decisions/${datasetId}`,
    decisionData
  );
  return response.data;
};

// Download original dataset
export const downloadOriginalDataset = async (datasetId) => {
  const response = await API.get(
    `/datasets/${datasetId}/download`,
    {
      responseType: "blob"
    }
  );

  return response.data;
};

// Download PDF research report
export const downloadResearchReport = async (datasetId) => {
  const response = await API.get(
    `/reports/${datasetId}/pdf`,
    {
      responseType: "blob"
    }
  );

  return response.data;
};


// Download Quality Assessment Report
export const downloadQualityAssessmentReport = async (datasetId) => {
  const response = await API.get(
    `/reports/${datasetId}/quality`,
    { responseType: "blob" }
  );

  return response.data;
};

// Download Correction History Report
export const downloadCorrectionHistoryReport = async (datasetId) => {
  const response = await API.get(
    `/reports/${datasetId}/correction-history`,
    { responseType: "blob" }
  );

  return response.data;
};


export default API;
