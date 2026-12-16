const API_BASE_URL = window.location.hostname === "127.0.0.1" ||
                     window.location.hostname === "localhost"
    ? "http://127.0.0.1:8000"
    : "https://courtflow-api.vercel.app";

const token = sessionStorage.getItem("access_token");

if (!token) {
    window.location.replace("login.html");
}

// DOM ELEMENTS

const form = document.getElementById("caseRegistrationForm");

const steps = document.querySelectorAll(".form-step");
const stepIndicators = document.querySelectorAll(".step");

const previousButton = document.getElementById("previousButton");
const nextButton = document.getElementById("nextButton");
const submitButton = document.getElementById("submitButton");

const partiesContainer = document.getElementById("partiesContainer");
const lawyersContainer = document.getElementById("lawyersContainer");

const registrationMessage = document.getElementById("registrationMessage");

let currentStep = 1;
const totalSteps = 5;

let lawyersData = [];

// API REQUEST HELPER

async function apiRequest(endpoint, options = {}) {

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            Authorization: `Bearer ${token}`,
            ...(options.headers || {})
        }
    });

    if (response.status === 401) {
        sessionStorage.clear();
        window.location.replace("login.html");
        throw new Error("Session expired");
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || `Request failed: ${endpoint}`);
    }

    return data;
}


// HANDLE AUTHENTICATION

async function initializePage() {

    try {

        const user = await apiRequest("/auth/me");

        if (!["admin", "clerk"].includes(user.role)) {
            alert("You do not have permission to register cases.");
            window.location.replace("index.html");
            return;
        }

        await loadDropdownData();

    } catch (error) {

        console.error(error);

        showMessage(
            "Unable to initialize the registration page. Check your backend connection.",
            "danger"
        );
    }
}


// NORMALIZE API LIST RESPONSES

function extractList(data) {

    if (Array.isArray(data)) {
        return data;
    }

    if (Array.isArray(data.items)) {
        return data.items;
    }

    if (Array.isArray(data.results)) {
        return data.results;
    }

    return [];
}


// CREATE DROPDOWN OPTIONS

function populateSelect(selectId, items, valueKeys, labelKeys, placeholder) {

    const select = document.getElementById(selectId);

    select.innerHTML = `<option value="">${placeholder}</option>`;

    items.forEach(item => {

        const value = valueKeys
            .map(key => item[key])
            .find(value => value !== undefined && value !== null);

        const label = labelKeys
            .map(key => item[key])
            .find(value => value !== undefined && value !== null);

        if (value === undefined) return;

        const option = document.createElement("option");

        option.value = value;
        option.textContent = label || `Record ${value}`;

        select.appendChild(option);
    });
}


// LOAD MASTER DATA

async function loadDropdownData() {

    const requests = [
        {
            endpoint: "/master-data/courts/",
            selectId: "courtId",
            valueKeys: ["court_id"],
            labelKeys: ["court_name"],
            placeholder: "Select Court"
        },
        {
            endpoint: "/master-data/case-types/",
            selectId: "caseTypeId",
            valueKeys: ["case_type_id"],
            labelKeys: ["type_name"],
            placeholder: "Select Case Type"
        },
        {
            endpoint: "/master-data/courtrooms/",
            selectId: "courtroomId",
            valueKeys: ["courtroom_id"],
            labelKeys: ["room_name", "room_number"],
            placeholder: "Select Courtroom"
        },
        {
            endpoint: "/judges/",
            selectId: "judgeId",
            valueKeys: ["judge_id", "id"],
            labelKeys: ["judge_name", "name", "full_name", "email"],
            placeholder: "Select Judge"
        },
        
    ];

    for (const request of requests) {

        try {

            const data = await apiRequest(request.endpoint);

            populateSelect(
                request.selectId,
                extractList(data),
                request.valueKeys,
                request.labelKeys,
                request.placeholder
            );

        } catch (error) {

            console.error(`Could not load ${request.endpoint}:`, error);

            const select = document.getElementById(request.selectId);

            select.innerHTML = `<option value="">Unable to load data</option>`;
        }
    }

    try {

        const data = await apiRequest("/lawyers/");

        lawyersData = extractList(data);

        document.querySelectorAll(".lawyer-id").forEach(select => {
            populateLawyerSelect(select);
        });

    } catch (error) {

        console.error("Could not load lawyers:", error);
    }
}


// POPULATE LAWYER SELECT

function populateLawyerSelect(select) {

    select.innerHTML = '<option value="">Select Lawyer</option>';

    lawyersData.forEach(lawyer => {

        const id = lawyer.lawyer_id;

        if (!id) return;

        const option = document.createElement("option");

        option.value = id;

        option.textContent =
            lawyer.name ||
            lawyer.full_name ||
            lawyer.email ||
            `Lawyer ${id}`;

        select.appendChild(option);
    });
}


// STEP NAVIGATION

function showStep(stepNumber) {

    currentStep = stepNumber;

    steps.forEach(section => {

        section.classList.toggle(
            "active",
            Number(section.dataset.step) === stepNumber
        );

    });

    stepIndicators.forEach(indicator => {

        const number = Number(indicator.dataset.step);

        indicator.classList.toggle("active", number === stepNumber);

        indicator.classList.toggle("completed", number < stepNumber);

    });

    previousButton.hidden = stepNumber === 1;

    nextButton.hidden = stepNumber === totalSteps;

    submitButton.hidden = stepNumber !== totalSteps;

    registrationMessage.textContent = "";

    if (stepNumber === totalSteps) {
        generateReview();
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


// VALIDATE CURRENT STEP

function validateCurrentStep() {

    const currentSection = document.querySelector(
        `.form-step[data-step="${currentStep}"]`
    );

    const requiredFields = currentSection.querySelectorAll("[required]");

    for (const field of requiredFields) {

        if (!field.checkValidity()) {

            field.reportValidity();
            return false;
        }
    }

    if (currentStep === 2) {

        const parties = collectParties();

        if (parties.length === 0) {
            showMessage("Add at least one case party.", "danger");
            return false;
        }
    }

    if (currentStep === 3) {

        const selectedLawyers = [
            ...document.querySelectorAll(".lawyer-id")
        ].filter(select => select.value);

        const lawyerIds = selectedLawyers.map(select => select.value);

        if (new Set(lawyerIds).size !== lawyerIds.length) {
            showMessage("A lawyer cannot be added more than once.", "danger");
            return false;
        }
    }

    if (currentStep === 4) {

        const hearingDate = new Date(
            document.getElementById("hearingDateTime").value
        );

        if (hearingDate <= new Date()) {
            showMessage("The first hearing must be scheduled in the future.", "danger");
            return false;
        }
    }

    return true;
}


// NEXT BUTTON

nextButton.addEventListener("click", () => {

    if (!validateCurrentStep()) return;

    showStep(currentStep + 1);

});


// PREVIOUS BUTTON

previousButton.addEventListener("click", () => {

    if (currentStep > 1) {
        showStep(currentStep - 1);
    }

});


// ADD PARTY

document.getElementById("addPartyButton").addEventListener("click", () => {

    const partyCard = document.createElement("div");

    partyCard.className = "party-card";

    partyCard.innerHTML = `
        <div class="party-card-header">
            <h6>New Party</h6>

            <button type="button" class="remove-button">
                <i class="bi bi-trash"></i>
            </button>
        </div>

        <div class="row g-3">

            <div class="col-md-6">
                <label class="form-label">Party Name *</label>
                <input type="text" class="form-control party-name" required>
            </div>

            <div class="col-md-6">
                <label class="form-label">Party Type *</label>
                <select class="form-select party-type" required>
                    <option value="individual">Individual</option>
                    <option value="organization">Organization</option>
                </select>
            </div>

            <div class="col-md-6">
                <label class="form-label">Contact Number</label>
                <input type="tel" class="form-control party-contact">
            </div>

            <div class="col-md-6">
                <label class="form-label">Party Role *</label>
                <select class="form-select party-role" required>
                    <option value="petitioner">Petitioner</option>
                    <option value="respondent">Respondent</option>
                    <option value="other">Other</option>
                </select>
            </div>

            <div class="col-12">
                <label class="form-label">Address</label>
                <textarea class="form-control party-address" rows="2"></textarea>
            </div>

        </div>
    `;

    partiesContainer.appendChild(partyCard);

    updatePartyNumbers();

});


// REMOVE PARTY

partiesContainer.addEventListener("click", event => {

    const button = event.target.closest(".remove-button");

    if (!button) return;

    const card = button.closest(".party-card");

    if (partiesContainer.querySelectorAll(".party-card").length <= 1) {
        return;
    }

    card.remove();

    updatePartyNumbers();

});


// UPDATE PARTY NUMBERS
function updatePartyNumbers() {
    const cards = partiesContainer.querySelectorAll(".party-card");

    cards.forEach((card, index) => {
        const heading = card.querySelector("h6");
        const removeButton = card.querySelector(".remove-button");

        if (heading) {
            heading.textContent = `Party ${index + 1}`;
        }

        if (removeButton) {
            removeButton.disabled = cards.length === 1;
        }
    });
}

// COLLECT PARTIES

function collectParties() {

    const cards = partiesContainer.querySelectorAll(".party-card");

    return [...cards].map(card => ({

        party_name: card.querySelector(".party-name").value.trim(),

        party_type: card.querySelector(".party-type").value,

        contact_number: card.querySelector(".party-contact").value.trim() || null,

        address: card.querySelector(".party-address").value.trim() || null,

        party_role: card.querySelector(".party-role").value

    }));

}


// ADD LAWYER

document.getElementById("addLawyerButton").addEventListener("click", () => {

    const lawyerCard = document.createElement("div");

    lawyerCard.className = "lawyer-card";

    lawyerCard.innerHTML = `

        <div class="row g-3">

            <div class="col-md-6">
                <label class="form-label">Select Lawyer</label>
                <select class="form-select lawyer-id">
                    <option value="">Select Lawyer</option>
                </select>
            </div>

            <div class="col-md-6">

                <div class="d-flex justify-content-between align-items-center">
                    <label class="form-label">Representation Role</label>

                    <button type="button" class="remove-button mb-2">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>

                <select class="form-select lawyer-role">
                    <option value="petitioner">Petitioner's Lawyer</option>
                    <option value="respondent">Respondent's Lawyer</option>
                    <option value="other">Other</option>
                </select>

            </div>

        </div>
    `;

    lawyersContainer.appendChild(lawyerCard);

    const select = lawyerCard.querySelector(".lawyer-id");

    populateLawyerSelect(select);

});


// REMOVE LAWYER

lawyersContainer.addEventListener("click", event => {

    const button = event.target.closest(".remove-button");

    if (!button) return;

    const card = button.closest(".lawyer-card");

    card.remove();

});


// COLLECT LAWYERS

function collectLawyers() {

    const rows = lawyersContainer.querySelectorAll(".lawyer-card");

    return [...rows]
        .filter(row => row.querySelector(".lawyer-id").value)
        .map(row => ({

            lawyer_id: Number(row.querySelector(".lawyer-id").value),

            representation_role: row.querySelector(".lawyer-role").value

        }));

}


// REVIEW GENERATION

function generateReview() {

    const parties = collectParties();

    const lawyers = collectLawyers();

    const court = document.getElementById("courtId");

    const caseType = document.getElementById("caseTypeId");

    const judge = document.getElementById("judgeId");

    const courtroom = document.getElementById("courtroomId");

    const value = id => document.getElementById(id).value || "Not provided";

    const selectedText = select =>
        select.selectedOptions[0]?.textContent || "Not selected";

    document.getElementById("reviewContent").innerHTML = `

        <div class="review-section">

            <h6>Case Information</h6>

            <div class="review-grid">

                <div class="review-item">
                    <small>Case Number</small>
                    <strong>${escapeHTML(value("caseNumber"))}</strong>
                </div>

                <div class="review-item">
                    <small>Case Title</small>
                    <strong>${escapeHTML(value("caseTitle"))}</strong>
                </div>

                <div class="review-item">
                    <small>Court</small>
                    <strong>${escapeHTML(selectedText(court))}</strong>
                </div>

                <div class="review-item">
                    <small>Case Type</small>
                    <strong>${escapeHTML(selectedText(caseType))}</strong>
                </div>

                <div class="review-item">
                    <small>Filing Date</small>
                    <strong>${escapeHTML(value("filingDate"))}</strong>
                </div>

                <div class="review-item">
                    <small>Status</small>
                    <strong>${escapeHTML(value("caseStatus"))}</strong>
                </div>

            </div>

        </div>

        <div class="review-section">

            <h6>Case Parties (${parties.length})</h6>

            <ul class="review-list">
                ${parties.map(party => `
                    <li>
                        ${escapeHTML(party.party_name)}
                        - ${escapeHTML(party.party_role)}
                    </li>
                `).join("")}
            </ul>

        </div>

        <div class="review-section">

            <h6>Legal Representation (${lawyers.length})</h6>

            <ul class="review-list">
                ${lawyers.length
                    ? lawyers.map(lawyer => {
                        const name = lawyersData.find(
                            item => Number(item.lawyer_id) === lawyer.lawyer_id
                        );

                        return `<li>
                            ${escapeHTML(name?.name || name?.full_name || name?.email || `Lawyer ${lawyer.lawyer_id}`)}
                            - ${escapeHTML(lawyer.representation_role)}
                        </li>`;
                    }).join("")
                    : "<li>No lawyers assigned</li>"
                }
            </ul>

        </div>

        <div class="review-section">

            <h6>Judge & Hearing</h6>

            <div class="review-grid">

                <div class="review-item">
                    <small>Judge</small>
                    <strong>${escapeHTML(selectedText(judge))}</strong>
                </div>

                <div class="review-item">
                    <small>Courtroom</small>
                    <strong>${escapeHTML(selectedText(courtroom))}</strong>
                </div>

                <div class="review-item">
                    <small>Hearing Date & Time</small>
                    <strong>${escapeHTML(value("hearingDateTime"))}</strong>
                </div>

                <div class="review-item">
                    <small>Hearing Notes</small>
                    <strong>${escapeHTML(value("hearingNotes"))}</strong>
                </div>

            </div>

        </div>

    `;

}


// ESCAPE HTML

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => ({

        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"

    })[character]);

}


// SUBMIT CASE

form.addEventListener("submit", async event => {

    event.preventDefault();

    if (!validateCurrentStep()) return;

    const payload = {

        case_number: document.getElementById("caseNumber").value.trim(),

        title: document.getElementById("caseTitle").value.trim(),

        court_id: Number(document.getElementById("courtId").value),

        case_type_id: Number(document.getElementById("caseTypeId").value),

        filing_date: `${document.getElementById("filingDate").value}T00:00:00`,

        status: document.getElementById("caseStatus").value,

        parties: collectParties(),

        lawyers: collectLawyers(),

        judge_id: Number(document.getElementById("judgeId").value),

        first_hearing: {

            courtroom_id: Number(document.getElementById("courtroomId").value),

            hearing_datetime: document.getElementById("hearingDateTime").value,

            hearing_notes: document.getElementById("hearingNotes").value.trim() || null

        }

    };


    try {

        submitButton.disabled = true;

        submitButton.innerHTML = `
            <span class="spinner-border spinner-border-sm me-2"></span>
            Registering...
        `;

        registrationMessage.textContent = "";

        const response = await apiRequest("/case-registration/", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(payload)

        });

        showMessage(
            response.message || "Case registered successfully.",
            "success"
        );

        submitButton.hidden = true;

        previousButton.hidden = true;

        nextButton.hidden = true;

        const successDetails = document.createElement("div");

        successDetails.className = "alert alert-success mt-3";

        successDetails.textContent =
            `Case registration completed. ${response.case_id ? `Case ID: ${response.case_id}` : ""}`;

        registrationMessage.appendChild(successDetails);

        const dashboardButton = document.createElement("a");

        dashboardButton.href = "index.html";

        dashboardButton.className = "btn btn-primary mt-3";

        dashboardButton.textContent = "Return to Dashboard";

        registrationMessage.appendChild(dashboardButton);

        form.querySelectorAll("input, select, textarea").forEach(field => {
            field.disabled = true;
        });

    } catch (error) {

        console.error("Registration failed:", error);

        showMessage(error.message || "Unable to register case.", "danger");

        submitButton.disabled = false;

        submitButton.innerHTML = `
            <i class="bi bi-check-lg"></i> Register Case
        `;

    }

});


// DISPLAY MESSAGES

function showMessage(message, type) {

    registrationMessage.className = `alert alert-${type}`;

    registrationMessage.textContent = message;

}


// INITIALIZE

updatePartyNumbers();

showStep(1);

initializePage();