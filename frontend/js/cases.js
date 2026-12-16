const authToken = sessionStorage.getItem("access_token");

const tableBody = document.getElementById("casesTableBody");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");

let allCases = [];


// API request handler
async function apiRequest(endpoint) {

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "GET",
        headers: {
            "Authorization": `Bearer ${authToken}`,
            "Content-Type": "application/json"
        }
    });

    if (response.status === 401) {
        sessionStorage.clear();
        window.location.href = "login.html";
        throw new Error("Session expired. Please log in again.");
    }

    if (!response.ok) {
        const error = await response.json();

        throw new Error(
            typeof error.detail === "string"
                ? error.detail
                : JSON.stringify(error.detail || "Unable to retrieve cases.")
        );
    }

    return response.json();
}


// Load cases
async function loadCases() {

    try {

        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">
                    Loading cases...
                </td>
            </tr>
        `;

        const data = await apiRequest("/cases/");

        allCases = Array.isArray(data)
            ? data
            : (data.items || data.cases || []);

        updateSummary();
        displayCases(allCases);

    } catch (error) {

        console.error("Cases loading error:", error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-danger">
                    ${escapeHTML(error.message)}
                </td>
            </tr>
        `;
    }
}


// Summary cards
function updateSummary() {

    document.getElementById("totalCases").textContent =
        allCases.length;

    const pending = allCases.filter(item =>
        ["pending", "under_review", "filed",
         "hearing_scheduled", "on_hold"].includes(item.status)
    ).length;

    const disposed = allCases.filter(item =>
        ["disposed", "closed"].includes(item.status)
    ).length;

    document.getElementById("pendingCases").textContent = pending;
    document.getElementById("disposedCases").textContent = disposed;
}


// Format status
function formatStatus(status) {

    return status
        ? status.replaceAll("_", " ")
        : "Unknown";
}


// Display cases
function displayCases(cases) {

    if (!cases.length) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">
                    No cases found.
                </td>
            </tr>
        `;

        return;
    }

    tableBody.innerHTML = cases.map(item => {

        const status = item.status || "unknown";

        return `
            <tr>

                <td class="case-number">
                    ${escapeHTML(item.case_number)}
                </td>

                <td class="case-title">
                    ${escapeHTML(item.title)}
                </td>

                <td>
                    ${formatDate(item.filing_date)}
                </td>

                <td>
                    <span class="status-badge status-${escapeHTML(status)}">
                        ${escapeHTML(formatStatus(status))}
                    </span>
                </td>

                <td>
                    <div class="case-actions">

                        <button type="button"
                            title="View Case"
                            onclick="viewCase(${Number(item.case_id)})">

                            <i class="bi bi-eye"></i>

                        </button>

                    </div>
                </td>

            </tr>
        `;

    }).join("");
}


// Search and filter
function filterCases() {

    const searchValue = searchInput.value.toLowerCase().trim();
    const selectedStatus = statusFilter.value;

    const filteredCases = allCases.filter(item => {

        const matchesSearch =
            String(item.case_number || "").toLowerCase().includes(searchValue) ||
            String(item.title || "").toLowerCase().includes(searchValue);

        const matchesStatus =
            !selectedStatus || item.status === selectedStatus;

        return matchesSearch && matchesStatus;

    });

    displayCases(filteredCases);
}


// Date formatting
function formatDate(dateValue) {

    if (!dateValue) return "—";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN");
}


// HTML escaping
function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


// View case
function viewCase(caseId) {
    window.location.href = `case-details.html?id=${caseId}`;
}


// Event listeners
searchInput.addEventListener("input", filterCases);

statusFilter.addEventListener("change", filterCases);

document.getElementById("refreshButton")
    .addEventListener("click", loadCases);


// Initialize
if (!authToken) {

    window.location.href = "login.html";

} else {

    loadCases();

}