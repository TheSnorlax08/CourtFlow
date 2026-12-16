const API_BASE_URL = window.location.hostname === "127.0.0.1" ||
                     window.location.hostname === "localhost"
    ? "http://127.0.0.1:8000"
    : "https://courtflow-api.vercel.app";


const token = sessionStorage.getItem("access_token");

if (!token) {
    window.location.replace("login.html");
}


// API helper
async function apiRequest(endpoint) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || "Unable to fetch data");
    }

    return data;
}


// Authentication
async function initializeDashboard() {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error("Session expired");
        }

        const user = await response.json();

        const allowedRoles = ["admin", "clerk", "judge", "lawyer"];

        if (!allowedRoles.includes(user.role)) {
            throw new Error("Invalid user role");
        }

        sessionStorage.setItem("user", JSON.stringify(user));

        const displayName =
            user.name || user.full_name || user.email || "User";

        const userName = document.getElementById("userName");

        if (userName) {
            userName.textContent = displayName;
        }

        const profileRole = document.querySelector(
            ".profile-section span"
        );

        if (profileRole) {
            profileRole.textContent = user.role.toUpperCase();
        }

        const welcomeMessage = document.querySelector(
            ".topbar-left p"
        );

        if (welcomeMessage) {
            welcomeMessage.textContent =
                `Welcome back, ${displayName}`;
        }

        configureNavigation(user.role);

        // Load dashboard only on the main dashboard page
        if (document.getElementById("totalCases")) {
            await loadDashboardData();
        }

    } catch (error) {
        console.error("Authentication error:", error);

        sessionStorage.clear();
        window.location.replace("login.html");
    }
}


// Navigation permissions
function configureNavigation(role) {

    const permissions = {
        admin: [
            "dashboard", "cases", "register-case", "hearings",
            "judges", "lawyers", "parties", "documents",
            "orders", "reports", "users"
        ],

        clerk: [
            "dashboard", "cases", "register-case", "hearings",
            "judges", "lawyers", "parties", "documents", "orders"
        ],

        judge: [
            "dashboard", "cases", "hearings", "documents", "orders"
        ],

        lawyer: [
            "dashboard", "cases", "hearings", "documents"
        ]
    };

    document.querySelectorAll("[data-page]").forEach(link => {
        const page = link.dataset.page;

        if (!permissions[role]?.includes(page)) {
            link.style.display = "none";
        }
    });
}


// Dashboard data
async function loadDashboardData() {

    try {
        const [caseStats, caseData, hearingData] =
            await Promise.all([
                apiRequest("/reports/case-statistics"),
                apiRequest("/cases/?page=1&limit=5"),
                apiRequest("/hearings/")
            ]);

        // Case statistics
        document.getElementById("totalCases").textContent =
            caseStats.total_cases;

        document.getElementById("pendingCases").textContent =
            caseStats.pending_cases;

        document.getElementById("disposedCases").textContent =
            caseStats.disposed_cases;

        // Upcoming hearings
        const now = new Date();

        const upcoming = hearingData
            .filter(item =>
                item.hearing_status === "scheduled" &&
                new Date(item.hearing_datetime) >= now
            )
            .sort((a, b) =>
                new Date(a.hearing_datetime) -
                new Date(b.hearing_datetime)
            );

        document.getElementById("upcomingHearings").textContent =
            upcoming.length;

        renderRecentCases(caseData.cases || []);
        renderUpcomingHearings(upcoming.slice(0, 5));

    } catch (error) {
        console.error("Dashboard loading error:", error);
    }
}


// Escape user-supplied text
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


// Recent cases
function renderRecentCases(cases) {

    const tbody = document.getElementById("recentCases");

    if (!tbody) return;

    if (!cases.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="text-center">
                    No case records available.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = cases.map(item => `
        <tr>
            <td>
                <strong>${escapeHTML(item.case_number)}</strong>
            </td>

            <td>${escapeHTML(item.title)}</td>

            <td>${item.filing_date
                ? new Date(item.filing_date).toLocaleDateString("en-IN")
                : "—"}
            </td>

            <td>
                <span class="status-badge">
                    ${escapeHTML(item.status)}
                </span>
            </td>
        </tr>
    `).join("");
}


// Upcoming hearings
function renderUpcomingHearings(hearings) {

    const container = document.getElementById(
        "upcomingHearingsList"
    );

    if (!container) return;

    if (!hearings.length) {
        container.innerHTML = `
            <i class="bi bi-calendar2-check"></i>
            <p>No upcoming hearings scheduled.</p>
        `;
        return;
    }

    container.innerHTML = hearings.map(item => `
        <div class="upcoming-hearing-item">
            <div class="hearing-date">
                <i class="bi bi-calendar-event"></i>
            </div>

            <div class="hearing-info">
                <strong>Case #${item.case_id}</strong>

                <span>
                    ${new Date(item.hearing_datetime)
                        .toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit"
                        })}
                </span>

                <small>Judge #${item.judge_id}</small>
            </div>
        </div>
    `).join("");
}


// Mobile sidebar
const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");

if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", () => {
        sidebar.classList.toggle("show");
    });
}


// Current date
const currentDate = document.getElementById("currentDate");

if (currentDate) {
    currentDate.textContent =
        new Intl.DateTimeFormat("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }).format(new Date());
}


// Logout
const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", () => {
        sessionStorage.clear();
        window.location.replace("login.html");
    });
}


// Initialize
initializeDashboard();