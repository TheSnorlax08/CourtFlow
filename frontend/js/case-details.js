const caseDetailsToken = sessionStorage.getItem("access_token");

const params = new URLSearchParams(window.location.search);
const caseId = params.get("id");

// Fetch data from backend APIs
async function getMasterData(endpoint) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        headers: {
            Authorization: `Bearer ${caseDetailsToken}`
        }
    });

    if (!response.ok) {
        throw new Error(`Failed to fetch ${endpoint}`);
    }

    return response.json();
}

// Format date
function formatDate(value) {
    if (!value) return "N/A";

    return new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

// Format date and time
function formatDateTime(value) {
    if (!value) return "N/A";

    return new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

// Safely display text inside HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// Load selected case details
async function loadCaseDetails() {
    if (!caseDetailsToken) {
        window.location.replace("login.html");
        return;
    }

    if (!caseId) {
        alert("Case ID is missing.");
        window.location.href = "cases.html";
        return;
    }

    try {
        // Fetch main case record
        const response = await fetch(`${API_BASE_URL}/cases/${caseId}`, {
            headers: {
                Authorization: `Bearer ${caseDetailsToken}`
            }
        });

        if (!response.ok) {
            throw new Error("Unable to fetch case details.");
        }

        const caseData = await response.json();

        // Fetch all required records
        const [
            caseParties,
            allParties,
            courts,
            caseTypes,
            caseLawyers,
            allLawyers,
            assignments,
            allJudges,
            allUsers,
            allHearings,
            allCourtrooms,
            allDocuments,
            allOrders
        ] = await Promise.all([
            getMasterData("/case-parties/"),
            getMasterData("/parties/"),
            getMasterData("/master-data/courts/"),
            getMasterData("/master-data/case-types/"),
            getMasterData("/case-lawyers/"),
            getMasterData("/lawyers/"),
            getMasterData("/case-assignments/"),
            getMasterData("/judges/"),
            getMasterData("/users/"),
            getMasterData("/hearings/"),
            getMasterData("/master-data/courtrooms/"),
            getMasterData("/documents/"),
            getMasterData("/court-orders/")
        ]);
        let statusHistory = [];

        try {
            statusHistory = await getMasterData(`/case-status/${caseId}/history`);
        } catch (error) {
            console.error("Status history could not be loaded:", error);
        }

        // CASE INFORMATION
        const selectedCourt = courts.find(
            court => Number(court.court_id) === Number(caseData.court_id)
        );

        const selectedCaseType = caseTypes.find(
            type => Number(type.case_type_id) === Number(caseData.case_type_id)
        );

        document.getElementById("caseTitle").textContent =
            caseData.title || "Untitled Case";

        document.getElementById("caseNumber").textContent =
            caseData.case_number || "N/A";

        document.getElementById("caseStatus").textContent =
            caseData.status || "Unknown";

        document.getElementById("infoCaseNumber").textContent =
            caseData.case_number || "N/A";

        document.getElementById("infoFilingDate").textContent =
            formatDate(caseData.filing_date);

        document.getElementById("infoStatus").textContent =
            caseData.status || "N/A";

        document.getElementById("infoCourt").textContent =
            selectedCourt?.court_name || "Unknown Court";

        document.getElementById("infoCaseType").textContent =
            selectedCaseType?.type_name || "Unknown Case Type";

        const filingUser = allUsers.find(
            user => Number(user.user_id) === Number(caseData.filed_by)
        );

        document.getElementById("infoFiledBy").textContent =
            filingUser?.full_name || "N/A";


        // PARTIES
        const selectedParties = caseParties.filter(
            item => Number(item.case_id) === Number(caseId)
        );

        const partyDetails = selectedParties.map(item => {
            const party = allParties.find(
                p => Number(p.party_id) === Number(item.party_id)
            );

            return {
                name: party?.party_name || "Unknown Party",
                role: item.party_role || "N/A",
                type: party?.party_type || "N/A",
                contact: party?.contact_number || "N/A",
                address: party?.address || "N/A"
            };
        });

        const partiesContainer = document.getElementById("partiesContainer");

        partiesContainer.innerHTML = partyDetails.length
            ? partyDetails.map(party => `
                <div class="party-item">
                    <h4>${escapeHTML(party.name)}</h4>
                    <p><strong>Role:</strong> ${escapeHTML(party.role)}</p>
                    <p><strong>Type:</strong> ${escapeHTML(party.type)}</p>
                    <p><strong>Contact:</strong> ${escapeHTML(party.contact)}</p>
                    <p><strong>Address:</strong> ${escapeHTML(party.address)}</p>
                </div>
            `).join("")
            : `<p class="empty-state">No parties associated with this case.</p>`;


        // LAWYERS
        const selectedLawyers = caseLawyers.filter(
            item =>
                Number(item.case_id) === Number(caseId) &&
                item.end_date === null
        );

        const lawyerDetails = selectedLawyers.map(item => {
            const lawyer = allLawyers.find(
                l => Number(l.lawyer_id) === Number(item.lawyer_id)
            );

            const lawyerUser = allUsers.find(
                user => Number(user.user_id) === Number(lawyer?.user_id)
            );

            return {
                name: lawyerUser?.full_name || "Lawyer name unavailable",
                registration: lawyer?.bar_registration_no || "N/A",
                specialization: lawyer?.specialization || "N/A",
                role: item.representation_role || "N/A"
            };
        });

        const lawyersContainer = document.getElementById("lawyersContainer");

        lawyersContainer.innerHTML = lawyerDetails.length
            ? lawyerDetails.map(lawyer => `
                <div class="lawyer-item">
                    <h4>${escapeHTML(lawyer.name)}</h4>
                    <p><strong>Role:</strong> ${escapeHTML(lawyer.role)}</p>
                    <p><strong>Bar Registration:</strong> ${escapeHTML(lawyer.registration)}</p>
                    <p><strong>Specialization:</strong> ${escapeHTML(lawyer.specialization)}</p>
                </div>
            `).join("")
            : `<p class="empty-state">No lawyers assigned to this case.</p>`;


        // ASSIGNED JUDGE
        const caseAssignments = assignments.filter(
            item => Number(item.case_id) === Number(caseId)
        );

        const selectedAssignment =
            caseAssignments.find(item => !item.end_date) ||
            caseAssignments.sort(
                (a, b) => new Date(b.assigned_date) - new Date(a.assigned_date)
            )[0];

        let judgeDetails = null;

        if (selectedAssignment) {
            const judge = allJudges.find(
                item => Number(item.judge_id) === Number(selectedAssignment.judge_id)
            );

            const judgeUser = allUsers.find(
                user => Number(user.user_id) === Number(judge?.user_id)
            );

            if (judge) {
                judgeDetails = {
                    name: judgeUser?.full_name || "Judge name unavailable",
                    designation: judge.designation || "N/A",
                    appointmentDate: judge.appointment_date,
                    assignedDate: selectedAssignment.assigned_date
                };
            }
        }

        const judgeContainer = document.getElementById("judgeContainer");

        judgeContainer.innerHTML = judgeDetails
            ? `
                <div class="judge-item">
                    <h4>${escapeHTML(judgeDetails.name)}</h4>
                    <p><strong>Designation:</strong> ${escapeHTML(judgeDetails.designation)}</p>
                    <p><strong>Appointment Date:</strong> ${formatDate(judgeDetails.appointmentDate)}</p>
                    <p><strong>Assigned Date:</strong> ${formatDate(judgeDetails.assignedDate)}</p>
                </div>
            `
            : `<p class="empty-state">No judge assigned to this case.</p>`;


        // HEARINGS
        const selectedHearings = allHearings
            .filter(item => Number(item.case_id) === Number(caseId))
            .sort((a, b) =>
                new Date(a.hearing_datetime) - new Date(b.hearing_datetime)
            );

        const hearingDetails = selectedHearings.map(hearing => {
            const courtroom = allCourtrooms.find(
                room => Number(room.courtroom_id) === Number(hearing.courtroom_id)
            );

            return {
                dateTime: hearing.hearing_datetime,
                status: hearing.hearing_status,
                notes: hearing.hearing_notes,
                courtroom: courtroom?.room_name ||
                    courtroom?.room_number ||
                    `Courtroom ${hearing.courtroom_id}`
            };
        });

        const hearingsContainer = document.getElementById("hearingsContainer");

        hearingsContainer.innerHTML = hearingDetails.length
            ? hearingDetails.map(hearing => `
                <div class="hearing-item">
                    <h4>${formatDate(hearing.dateTime)}</h4>
                    <p><strong>Time:</strong> ${
                        new Date(hearing.dateTime).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true
                        })
                    }</p>
                    <p><strong>Courtroom:</strong> ${escapeHTML(hearing.courtroom)}</p>
                    <p><strong>Status:</strong> ${escapeHTML(hearing.status)}</p>
                    <p><strong>Notes:</strong> ${escapeHTML(hearing.notes || "No notes available")}</p>
                </div>
            `).join("")
            : `<p class="empty-state">No hearings scheduled for this case.</p>`;


        // DOCUMENTS
        const documentDetails = allDocuments.filter(
            item => Number(item.case_id) === Number(caseId)
        );

        const documentsContainer = document.getElementById("documentsContainer");

        documentsContainer.innerHTML = documentDetails.length
            ? documentDetails.map(doc => `
                <div class="document-item">
                    <h4>${escapeHTML(doc.document_name)}</h4>
                    <p><strong>Type:</strong> ${escapeHTML(doc.document_type)}</p>
                    <p><strong>Uploaded:</strong> ${formatDate(doc.uploaded_at)}</p>
                    <button class="btn btn-outline-primary"
                        onclick="downloadDocument(${Number(doc.document_id)})">
                        <i class="bi bi-download"></i> Download
                    </button>
                </div>
            `).join("")
            : `<p class="empty-state">No documents uploaded for this case.</p>`;


        // COURT ORDERS
        const selectedOrders = allOrders.filter(
            order => Number(order.case_id) === Number(caseId)
        );

        const ordersContainer = document.getElementById("ordersContainer");

        ordersContainer.innerHTML = selectedOrders.length
            ? selectedOrders.map(order => {
                const orderJudge = allJudges.find(
                    judge => Number(judge.judge_id) === Number(order.judge_id)
                );

                const orderJudgeUser = allUsers.find(
                    user => Number(user.user_id) === Number(orderJudge?.user_id)
                );

                return `
                    <div class="order-item">
                        <h4>Order #${Number(order.order_id)}</h4>
                        <p><strong>Order Date:</strong> ${formatDate(order.order_date)}</p>
                        <p><strong>Description:</strong> ${escapeHTML(order.order_description)}</p>
                        <p><strong>Judge:</strong> ${escapeHTML(orderJudgeUser?.full_name || "N/A")}</p>
                        <p><strong>Hearing ID:</strong> ${escapeHTML(order.hearing_id ?? "N/A")}</p>
                    </div>
                `;
            }).join("")
            : `<p class="empty-state">No court orders recorded for this case.</p>`;


        // CASE STATUS HISTORY
        const historyDetails = statusHistory.map(history => {
            const user = allUsers.find(
                item => Number(item.user_id) === Number(history.updated_by)
            );

            return {
                oldStatus: history.old_status,
                newStatus: history.new_status,
                changedAt: history.changed_at,
                updatedBy: user?.full_name || "Unknown User"
            };
        }).sort((a, b) => new Date(a.changedAt) - new Date(b.changedAt));

        const historyContainer = document.getElementById("historyContainer");

        historyContainer.innerHTML = historyDetails.length
            ? historyDetails.map(history => `
                <div class="history-item">
                    <h4>${escapeHTML(
                        (history.newStatus || "Unknown").replaceAll("_", " ").toUpperCase()
                    )}</h4>
                    <p><strong>Previous Status:</strong> ${escapeHTML(
                        history.oldStatus || "Initial Status"
                    )}</p>
                    <p><strong>Updated By:</strong> ${escapeHTML(history.updatedBy)}</p>
                    <p><strong>Date:</strong> ${formatDateTime(history.changedAt)}</p>
                </div>
            `).join("")
            : `<p class="empty-state">No status history available.</p>`;

    } catch (error) {
        console.error("Case details error:", error);
        alert("Could not load case details. Check the browser console.");
    }
}


// DOWNLOAD DOCUMENT
async function downloadDocument(documentId) {
    try {
        const response = await fetch(
            `${API_BASE_URL}/documents/${documentId}/download`,
            {
                headers: {
                    Authorization: `Bearer ${caseDetailsToken}`
                }
            }
        );

        if (!response.ok) {
            throw new Error("Document download failed.");
        }

        const blob = await response.blob();
        const downloadUrl = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = downloadUrl;
        link.download = `document-${documentId}`;
        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);

    } catch (error) {
        console.error("Download error:", error);
        alert("Unable to download document.");
    }
}

// Initialize Case Editing
async function initializeCaseEditing() {
    const editButton = document.getElementById("editCaseButton");
    const editForm = document.getElementById("editCaseForm");

    if (!editButton || !editForm) return;

    const modalElement = document.getElementById("editCaseModal");
    const editModal = new bootstrap.Modal(modalElement);

    let currentCase;

    // Open edit modal
    editButton.addEventListener("click", async () => {
        try {
            currentCase = await getMasterData(`/cases/${caseId}`);

            const [courts, caseTypes] = await Promise.all([
                getMasterData("/master-data/courts/"),
                getMasterData("/master-data/case-types/")
            ]);

            // Populate court options
            document.getElementById("editCourt").innerHTML =
                courts.map(court => `
                    <option value="${court.court_id}">
                        ${court.court_name}
                    </option>
                `).join("");

            // Populate case type options
            document.getElementById("editCaseType").innerHTML =
                caseTypes.map(type => `
                    <option value="${type.case_type_id}">
                        ${type.type_name}
                    </option>
                `).join("");

            // Fill existing case information
            document.getElementById("editCaseNumber").value =
                currentCase.case_number;

            document.getElementById("editCaseTitle").value =
                currentCase.title;

            document.getElementById("editFilingDate").value =
                currentCase.filing_date;

            document.getElementById("editCourt").value =
                currentCase.court_id;

            document.getElementById("editCaseType").value =
                currentCase.case_type_id;

            document.getElementById("editCaseStatus").value =
                currentCase.status;

            editModal.show();

        } catch (error) {
            console.error("Edit modal error:", error);
            alert("Unable to load case information.");
        }
    });

    // Save updated case
    editForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const updatedData = {
            case_number: document.getElementById("editCaseNumber").value,
            title: document.getElementById("editCaseTitle").value,
            filing_date: document.getElementById("editFilingDate").value,
            court_id: Number(document.getElementById("editCourt").value),
            case_type_id: Number(document.getElementById("editCaseType").value),
            status: document.getElementById("editCaseStatus").value
        };

        try {
            const response = await fetch(
                `${API_BASE_URL}/cases/${caseId}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${caseDetailsToken}`
                    },
                    body: JSON.stringify(updatedData)
                }
            );

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail || "Case update failed.");
            }

            alert("Case updated successfully!");

            editModal.hide();

            await loadCaseDetails();

        } catch (error) {
            console.error("Case update error:", error);
            alert(error.message);
        }
    });
}
// Lawyer Reassignment
async function initializeLawyerReassignment() {
    const button = document.getElementById("reassignLawyerButton");
    const form = document.getElementById("reassignLawyerForm");
    const lawyerSelect = document.getElementById("newLawyerId");

    if (!button || !form || !lawyerSelect) return;

    const modal = new bootstrap.Modal(
        document.getElementById("reassignLawyerModal")
    );

    button.addEventListener("click", async () => {
        try {
            const lawyers = await getMasterData("/lawyers/");

            lawyerSelect.innerHTML =
                '<option value="">Select Lawyer</option>';

            lawyers.forEach(lawyer => {
                const option = document.createElement("option");
                option.value = lawyer.lawyer_id;
                option.textContent = `Lawyer ID: ${lawyer.lawyer_id}`;
                lawyerSelect.appendChild(option);
            });

            modal.show();

        } catch (error) {
            alert("Unable to load lawyers.");
            console.error(error);
        }
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const payload = {
            lawyer_id: Number(lawyerSelect.value),
            representation_role:
                document.getElementById("lawyerRepresentationRole").value
        };

        try {
            const response = await fetch(
                `${API_BASE_URL}/case-lawyers/reassign/${caseId}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${caseDetailsToken}`
                    },
                    body: JSON.stringify(payload)
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.detail || "Reassignment failed");
            }

            alert("Lawyer reassigned successfully!");

            modal.hide();
            form.reset();

            await loadCaseDetails();

        } catch (error) {
            alert(error.message);
            console.error(error);
        }
    });
}

initializeLawyerReassignment();

// Initialize page
loadCaseDetails();
initializeCaseEditing();
