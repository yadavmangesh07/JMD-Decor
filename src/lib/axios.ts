import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

const CORRELATION_ID_HEADER = "X-Correlation-ID";

// 1. Create the Axios instance
const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// 2. Add Request Interceptor
apiClient.interceptors.request.use(
  (config) => {
    // Inject the universal traceability tracking token header
    const correlationId = crypto.randomUUID();
    config.headers[CORRELATION_ID_HEADER] = correlationId;

    // Get token from local storage
    const token = localStorage.getItem("token");
    
    // If token exists, attach it to the header
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 3. Add Response Interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Extract the correlation ID generated for this request lifecycle
    const correlationId = error.config?.headers?.[CORRELATION_ID_HEADER] || "System-UI";
    const status = error.response?.status || "Network/Server Unreachable";
    const errorMessage = error.response?.data?.message || error.message;

    // Universal client console message template style matching backend patterns
    console.error(
      `[API Error] Status: ${status} | TraceID: ${correlationId} - Message: ${errorMessage}`
    );

    if (error.response && error.response.status === 403) {
      console.error("Access Forbidden. You might not have the right permissions.");
    }
    
    return Promise.reject(error);
  }
);

export default apiClient;