const hearingToken = sessionStorage.getItem("access_token");

const hearingHeaders = {
    "Authorization": `Bearer ${hearingToken}`,
    "Content-Type": "application/json"
};

const scheduleModal = new bootstrap.Modal(
    document.getElementById("scheduleModal")
);

const detailsModal = new bootstrap.Modal(
    document.getElementById("detailsModal")
);

let hearings = [];
let cases = [];
let judges = [];
let courtrooms = [];

const tableBody = document.getElementById("hearingsTableBody");


async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            ...hearingHeaders,
            ...options.headers
        }
    });

    if (response.status === 401 || response.status === 403) {
        throw new Error("You are not authorized to perform this action.");
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || "Request failed");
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


function formatDate(value) {
    return new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


function getCase(caseId) {
    return cases.find(item => item.case_id === caseId);
}


function getJudge(judgeId) {
    return judges.find(item => item.judge_id === judgeId);
}


function getCourtroom(roomId) {
    return courtrooms.find(item => item.courtroom_id === roomId);
}


// Load all required information

async function loadMasterData() {
    const [caseData, judgeData, courtroomData] = await Promise.all([
        apiRequest("/cases/?page=1&limit=100"),
        apiRequest("/judges/"),
        apiRequest("/master-data/courtrooms/")
    ]);

    cases = caseData.cases || [];
    judges = judgeData;
    courtrooms = courtroomData;

    populateDropdowns();
}


function populateDropdowns() {
    const caseSelect = document.getElementById("caseSelect");
    const judgeSelect = document.getElementById("judgeSelect");
    const courtroomSelect = document.getElementById("courtroomSelect");

    caseSelect.innerHTML = '<option value="">Select Case</option>';

    cases.forEach(item => {
        caseSelect.innerHTML += `
            <option value="${item.case_id}">
                ${escapeHTML(item.case_number)} - ${escapeHTML(item.title)}
            </option>
        `;
    });

    judgeSelect.innerHTML = '<option value="">Select Judge</option>';

    judges.forEach(item => {
        judgeSelect.innerHTML += `
            <option value="${item.judge_id}">
                Judge #${item.judge_id}
            </option>
        `;
    });

    courtroomSelect.innerHTML =
        '<option value="">Select Courtroom</option>';

    courtrooms.forEach(item => {
        courtroomSelect.innerHTML += `
            <option value="${item.courtroom_id}">
                ${escapeHTML(item.room_number)} - ${escapeHTML(item.room_name || "")}
            </option>
        `;
    });
}


// Load hearings

async function loadHearings() {
    try {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center">Loading...</td>
            </tr>
        `;

        hearings = await apiRequest("/hearings/");

        updateStatistics();
        renderHearings();

    } catch (error) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-danger">
                    ${escapeHTML(error.message)}
                </td>
            </tr>
        `;
    }
}


// Dashboard statistics

function updateStatistics() {
    const now = new Date();

    document.getElementById("totalHearings").textContent =
        hearings.length;

    document.getElementById("upcomingHearings").textContent =
        hearings.filter(item =>
            item.hearing_status === "scheduled" &&
            new Date(item.hearing_datetime) >= now
        ).length;

    document.getElementById("completedHearings").textContent =
        hearings.filter(item =>
            item.hearing_status === "completed"
        ).length;

    document.getElementById("adjournedHearings").textContent =
        hearings.filter(item =>
            item.hearing_status === "adjourned"
        ).length;
}


// Render hearing table

function renderHearings() {
    const search = document.getElementById("searchInput")
        .value.toLowerCase();

    const status = document.getElementById("statusFilter").value;
    const date = document.getElementById("dateFilter").value;

    const filtered = hearings.filter(item => {
        const caseInfo = getCase(item.case_id);

        const caseNumber = caseInfo?.case_number || "";
        const title = caseInfo?.title || "";

        const matchesSearch =
            caseNumber.toLowerCase().includes(search) ||
            title.toLowerCase().includes(search) ||
            String(item.hearing_id).includes(search);

        const matchesStatus =
            !status || item.hearing_status === status;

        const matchesDate =
            !date || item.hearing_datetime.slice(0, 10) === date;

        return matchesSearch && matchesStatus && matchesDate;
    });

    tableBody.innerHTML = "";

    document.getElementById("emptyState")
        .classList.toggle("d-none", filtered.length > 0);

    if (filtered.length === 0) {
        return;
    }

    filtered.sort((a, b) =>
        new Date(a.hearing_datetime) -
        new Date(b.hearing_datetime)
    );

    filtered.forEach(item => {
        const caseInfo = getCase(item.case_id);

        const badgeClass = `status-${item.hearing_status}`;

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>#${item.hearing_id}</td>

            <td>
                <strong>${escapeHTML(caseInfo?.case_number || `Case #${item.case_id}`)}</strong>
                <br>
                <small>${escapeHTML(caseInfo?.title || "Case details unavailable")}</small>
            </td>

            <td>${formatDate(item.hearing_datetime)}</td>

            <td>Judge #${item.judge_id}</td>

            <td>${escapeHTML(getCourtroom(item.courtroom_id)?.room_number || `Room #${item.courtroom_id}`)}</td>

            <td>
                <span class="status-badge ${badgeClass}">
                    ${escapeHTML(item.hearing_status)}
                </span>
            </td>

            <td>
                <button class="action-btn"
                    data-action="view"
                    data-id="${item.hearing_id}"
                    title="View Details">
                    <i class="bi bi-eye"></i>
                </button>

                ${canManageHearings() ? `
                    <button class="action-btn"
                        data-action="status"
                        data-id="${item.hearing_id}"
                        title="Update Status">
                        <i class="bi bi-pencil-square"></i>
                    </button>
                ` : ""}
            </td>
        `;

        tableBody.appendChild(row);
    });
}


// Role permission

function canManageHearings() {
    const user = JSON.parse(sessionStorage.getItem("user") || "{}");

    return ["admin", "clerk"].includes(user.role);
}


// View hearing details

function viewHearing(hearingId) {
    const item = hearings.find(
        hearing => hearing.hearing_id === hearingId
    );

    if (!item) return;

    const caseInfo = getCase(item.case_id);
    const judgeInfo = getJudge(item.judge_id);
    const roomInfo = getCourtroom(item.courtroom_id);

    document.getElementById("hearingDetails").innerHTML = `
        <div class="detail-row">
            <span>Hearing ID</span>
            <span>#${item.hearing_id}</span>
        </div>

        <div class="detail-row">
            <span>Case Number</span>
            <span>${escapeHTML(caseInfo?.case_number || item.case_id)}</span>
        </div>

        <div class="detail-row">
            <span>Case Title</span>
            <span>${escapeHTML(caseInfo?.title || "Unavailable")}</span>
        </div>

        <div class="detail-row">
            <span>Judge</span>
            <span>${judgeInfo ? `Judge #${judgeInfo.judge_id}` : "Unavailable"}</span>
        </div>

        <div class="detail-row">
            <span>Courtroom</span>
            <span>${escapeHTML(roomInfo?.room_number || item.courtroom_id)}</span>
        </div>

        <div class="detail-row">
            <span>Date & Time</span>
            <span>${formatDate(item.hearing_datetime)}</span>
        </div>

        <div class="detail-row">
            <span>Status</span>
            <span>${escapeHTML(item.hearing_status)}</span>
        </div>

        <div class="detail-row">
            <span>Notes</span>
            <span>${escapeHTML(item.hearing_notes || "No notes")}</span>
        </div>

        ${caseInfo ? `
            <div class="mt-3">
                <a href="case-details.html?id=${item.case_id}"
                   class="btn btn-primary-custom btn-sm">
                    Open Case Details
                </a>
            </div>
        ` : ""}
    `;

    detailsModal.show();
}


// Update hearing status

async function updateHearingStatus(hearingId) {
    const item = hearings.find(
        hearing => hearing.hearing_id === hearingId
    );

    if (!item) return;

    const newStatus = prompt(
        "Enter new status:\nscheduled, completed, adjourned, cancelled",
        item.hearing_status
    );

    if (!newStatus) return;

    const validStatuses = [
        "scheduled",
        "completed",
        "adjourned",
        "cancelled"
    ];

    if (!validStatuses.includes(newStatus)) {
        alert("Invalid hearing status.");
        return;
    }

    try {
        await apiRequest(
            `/hearings/${hearingId}/status`,
            {
                method: "PATCH",
                body: JSON.stringify({
                    hearing_status: newStatus
                })
            }
        );

        alert("Hearing status updated successfully.");

        await loadHearings();

    } catch (error) {
        alert(error.message);
    }
}


// Schedule new hearing

document.getElementById("scheduleForm")
    .addEventListener("submit", async function(event) {

        event.preventDefault();

        const errorBox = document.getElementById("scheduleError");
        const submitBtn = document.getElementById("scheduleSubmitBtn");

        errorBox.classList.add("d-none");

        const payload = {
            case_id: Number(document.getElementById("caseSelect").value),
            judge_id: Number(document.getElementById("judgeSelect").value),
            courtroom_id: Number(document.getElementById("courtroomSelect").value),
            hearing_datetime: document.getElementById("hearingDateTime").value,
            hearing_status: "scheduled",
            hearing_notes: document.getElementById("hearingNotes").value
        };

        submitBtn.disabled = true;
        submitBtn.textContent = "Scheduling...";

        try {
            await apiRequest("/hearings/", {
                method: "POST",
                body: JSON.stringify(payload)
            });

            alert("Hearing scheduled successfully.");

            this.reset();
            scheduleModal.hide();

            await loadHearings();

        } catch (error) {
            errorBox.textContent = error.message;
            errorBox.classList.remove("d-none");

        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = "Schedule Hearing";
        }
    });


// Table actions

tableBody.addEventListener("click", function(event) {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const hearingId = Number(button.dataset.id);

    if (button.dataset.action === "view") {
        viewHearing(hearingId);
    }

    if (button.dataset.action === "status") {
        updateHearingStatus(hearingId);
    }
});


// Open scheduling modal

document.getElementById("openScheduleBtn")
    .addEventListener("click", () => {

        if (!canManageHearings()) {
            alert("Only Admins and Clerks can schedule hearings.");
            return;
        }

        scheduleModal.show();
    });


// Filters

document.getElementById("searchInput")
    .addEventListener("input", renderHearings);

document.getElementById("statusFilter")
    .addEventListener("change", renderHearings);

document.getElementById("dateFilter")
    .addEventListener("change", renderHearings);

document.getElementById("refreshBtn")
    .addEventListener("click", loadHearings);


// Initial loading

async function initializeHearings() {
    if (!hearingToken) {
        window.location.href = "login.html";
        return;
    }

    try {
        await loadMasterData();
        await loadHearings();

        if (!canManageHearings()) {
            document.getElementById("openScheduleBtn").style.display = "none";
        }

    } catch (error) {
        alert("Unable to load hearing data: " + error.message);
    }
}

initializeHearings();