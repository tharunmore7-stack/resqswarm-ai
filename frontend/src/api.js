import { offlineDemoStore } from "./demoFallback";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "") || "http://127.0.0.1:8000";

async function apiRequest(path, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      signal: controller.signal,
      ...options,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = data?.detail || `Request failed with status ${response.status}`;
      throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
    }
    return { ...data, offline_demo: false };
  } finally {
    clearTimeout(timer);
  }
}

function isNetworkFailure(err) {
  if (!err) return false;
  return (
    err.name === "AbortError" ||
    err.name === "TypeError" ||
    /failed to fetch|networkerror|load failed|network request failed/i.test(err.message || "")
  );
}

export async function fetchDashboard() {
  try {
    return await apiRequest("/api/dashboard", {}, 5000);
  } catch (err) {
    if (isNetworkFailure(err)) {
      return offlineDemoStore.getDashboard();
    }
    throw err;
  }
}

export async function submitEmergencyRequest(payload) {
  try {
    return await apiRequest(
      "/api/requests",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      60000
    );
  } catch (err) {
    if (isNetworkFailure(err)) {
      return offlineDemoStore.submitRequest(payload);
    }
    throw err;
  }
}

export async function analyzeExistingRequest(requestId) {
  try {
    return await apiRequest(
      `/api/requests/${encodeURIComponent(requestId)}/analyze`,
      { method: "POST" },
      60000
    );
  } catch (err) {
    if (isNetworkFailure(err)) {
      return offlineDemoStore.analyzeExisting(requestId);
    }
    throw err;
  }
}

export async function updateInventoryQuantity(itemId, quantity) {
  try {
    return await apiRequest(`/api/inventory/${encodeURIComponent(itemId)}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
    });
  } catch (err) {
    if (isNetworkFailure(err)) {
      return offlineDemoStore.updateInventory(itemId, quantity);
    }
    throw err;
  }
}

export async function updateDeliveryStatus(deliveryId, status) {
  try {
    return await apiRequest(`/api/deliveries/${encodeURIComponent(deliveryId)}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  } catch (err) {
    if (isNetworkFailure(err)) {
      return offlineDemoStore.updateDelivery(deliveryId, status);
    }
    throw err;
  }
}

export async function resetDemoData() {
  try {
    return await apiRequest("/api/reset", { method: "POST" });
  } catch (err) {
    if (isNetworkFailure(err)) {
      return offlineDemoStore.reset();
    }
    throw err;
  }
}
