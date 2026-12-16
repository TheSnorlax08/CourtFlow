const reportToken = sessionStorage.getItem("access_token");

const reportHeaders = {
    "Authorization": `Bearer ${reportToken}`,
    "Content-Type": "application/json"
};

let reportCharts = {};

let reportData = {
    caseStatistics: null,
    caseTypes: [],
    hearingStatistics: null,
    monthlyTrends: [],
    judgeWorkload: [],
    courtPerformance: []
};


async function reportAPI(endpoint) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        headers: reportHeaders
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || "Unable to load report");
    }

    return data;
}


function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


function destroyChart(name) {
    if (reportCharts[name]) {
        reportCharts[name].destroy();
    }
}


function createChart(name, config) {
    destroyChart(name);

    const canvas = document.getElementById(name);

    if (!canvas) return;

    reportCharts[name] = new Chart(canvas, config);
}


// Build query string from filters

function getDateQuery() {
    const start = document.getElementById("startDate").value;
    const end = document.getElementById("endDate").value;

    if (start && end && start > end) {
        throw new Error("Start date cannot be later than end date.");
    }

    const params = new URLSearchParams();

    if (start) params.append("start_date", start);
    if (end) params.append("end_date", end);

    const query = params.toString();

    return query ? `?${query}` : "";
}


// Load reports

async function loadReports() {

    const errorBox = document.getElementById("reportError");

    errorBox.classList.add("d-none");

    try {
        const dateQuery = getDateQuery();

        const [
            caseStats,
            caseTypes,
            hearingStats,
            monthlyTrends,
            judgeWorkload,
            courtPerformance
        ] = await Promise.all([
            reportAPI(`/reports/case-statistics${dateQuery}`),
            reportAPI("/reports/case-types"),
            reportAPI(`/reports/hearing-statistics${dateQuery}`),
            reportAPI("/reports/monthly-trends"),
            reportAPI("/reports/judge-workload"),
            reportAPI("/reports/court-performance")
        ]);

        reportData = {
            caseStatistics: caseStats,
            caseTypes,
            hearingStatistics: hearingStats,
            monthlyTrends,
            judgeWorkload,
            courtPerformance
        };

        updateSummaryCards();
        renderCharts();
        renderJudgeWorkload();

    } catch (error) {
        errorBox.textContent = error.message;
        errorBox.classList.remove("d-none");
    }
}


// Summary cards

function updateSummaryCards() {
    const cases = reportData.caseStatistics;
    const hearings = reportData.hearingStatistics;

    document.getElementById("totalCases").textContent =
        cases.total_cases;

    document.getElementById("pendingCases").textContent =
        cases.pending_cases;

    document.getElementById("disposedCases").textContent =
        cases.disposed_cases;

    document.getElementById("totalHearings").textContent =
        hearings.total_hearings;
}


// Case status chart

function renderCaseStatusChart() {
    const data = reportData.caseStatistics.status_breakdown;

    createChart("caseStatusChart", {
        type: "doughnut",

        data: {
            labels: Object.keys(data),
            datasets: [{
                data: Object.values(data),
                borderWidth: 2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });
}


// Case type chart

function renderCaseTypeChart() {
    createChart("caseTypeChart", {
        type: "bar",

        data: {
            labels: reportData.caseTypes.map(item => item.case_type),

            datasets: [{
                label: "Cases",
                data: reportData.caseTypes.map(item => item.total_cases),
                borderRadius: 4
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            },

            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}


// Monthly trend chart

function renderMonthlyChart() {
    createChart("monthlyChart", {
        type: "line",

        data: {
            labels: reportData.monthlyTrends.map(item => item.month),

            datasets: [{
                label: "New Cases",
                data: reportData.monthlyTrends.map(item => item.total_cases),
                tension: 0.3,
                fill: true
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            }
        }
    });
}


// Hearing chart

function renderHearingChart() {
    const data = reportData.hearingStatistics.status_breakdown;

    createChart("hearingChart", {
        type: "doughnut",

        data: {
            labels: Object.keys(data),
            datasets: [{
                data: Object.values(data),
                borderWidth: 2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });
}


// Court performance chart

function renderCourtChart() {
    createChart("courtChart", {
        type: "bar",

        data: {
            labels: reportData.courtPerformance.map(item => item.court_name),

            datasets: [
                {
                    label: "Total Cases",
                    data: reportData.courtPerformance.map(item => item.total_cases)
                },
                {
                    label: "Disposed Cases",
                    data: reportData.courtPerformance.map(item => item.disposed_cases)
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            }
        }
    });
}


// Render all charts

function renderCharts() {
    renderCaseStatusChart();
    renderCaseTypeChart();
    renderMonthlyChart();
    renderHearingChart();
    renderCourtChart();
}


// Judge workload table

function renderJudgeWorkload() {
    const tbody = document.getElementById("judgeWorkloadBody");

    tbody.innerHTML = "";

    if (!reportData.judgeWorkload.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="text-center">
                    No judge records found.
                </td>
            </tr>
        `;
        return;
    }

    reportData.judgeWorkload.forEach(item => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>
                <strong>${escapeHTML(item.judge_name)}</strong>
                <br>
                <small>Judge ID: ${item.judge_id}</small>
            </td>

            <td>${escapeHTML(item.designation || "Not specified")}</td>

            <td>${item.assigned_cases}</td>

            <td>${item.total_hearings}</td>
        `;

        tbody.appendChild(row);
    });
}


// CSV export

function exportReportsCSV() {
    const rows = [
        ["REPORT", "CATEGORY", "VALUE"],

        ["Case Statistics", "Total Cases", reportData.caseStatistics.total_cases],
        ["Case Statistics", "Pending Cases", reportData.caseStatistics.pending_cases],
        ["Case Statistics", "Disposed Cases", reportData.caseStatistics.disposed_cases],
        ["Case Statistics", "Reopened Cases", reportData.caseStatistics.reopened_cases],

        ...reportData.caseTypes.map(item => [
            "Case Type",
            item.case_type,
            item.total_cases
        ]),

        ...Object.entries(reportData.hearingStatistics.status_breakdown)
            .map(([status, count]) => [
                "Hearing Statistics",
                status,
                count
            ]),

        ...reportData.judgeWorkload.map(item => [
            "Judge Workload",
            item.judge_name,
            `Assigned Cases: ${item.assigned_cases}; Hearings: ${item.total_hearings}`
        ]),

        ...reportData.courtPerformance.map(item => [
            "Court Performance",
            item.court_name,
            `Total Cases: ${item.total_cases}; Disposed: ${item.disposed_cases}`
        ])
    ];

    const csv = rows.map(row =>
        row.map(value =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(",")
    ).join("\n");

    const blob = new Blob(
        ["\uFEFF" + csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const link = document.createElement("a");

    link.href = URL.createObjectURL(blob);
    link.download = "courtflow-reports.csv";

    link.click();

    URL.revokeObjectURL(link.href);
}


// Event listeners

document.getElementById("applyFilters")
    .addEventListener("click", loadReports);

document.getElementById("clearFilters")
    .addEventListener("click", () => {
        document.getElementById("startDate").value = "";
        document.getElementById("endDate").value = "";

        loadReports();
    });

document.getElementById("refreshReports")
    .addEventListener("click", loadReports);

document.getElementById("exportCSV")
    .addEventListener("click", () => {
        if (!reportData.caseStatistics) {
            alert("Load reports before exporting.");
            return;
        }

        exportReportsCSV();
    });


// Initial loading

if (!reportToken) {
    window.location.href = "login.html";
} else {
    loadReports();
}