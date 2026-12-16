const usersToken = sessionStorage.getItem("access_token");

const createUserForm = document.getElementById("createUserForm");
const usersTable = document.getElementById("usersTable");
const formMessage = document.getElementById("formMessage");
const createUserButton = document.getElementById("createUserButton");

async function userAPI(endpoint, options = {}) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            Authorization: `Bearer ${usersToken}`,
            ...options.headers
        }
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || "Request failed.");
    }

    return response.json();
}

function escapeUserHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

async function loadUsers() {
    try {
        const users = await userAPI("/users/");

        document.getElementById("totalUsers").textContent = users.length;
        document.getElementById("activeUsers").textContent =
            users.filter(user => user.is_active).length;
        document.getElementById("inactiveUsers").textContent =
            users.filter(user => !user.is_active).length;

        if (!users.length) {
            usersTable.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center">No users registered.</td>
                </tr>`;
            return;
        }

        usersTable.innerHTML = users.map(user => `
            <tr>
                <td>${user.user_id}</td>
                <td>${escapeUserHTML(user.full_name)}</td>
                <td>${escapeUserHTML(user.email)}</td>
                <td>
                    <span class="role-badge">
                        ${escapeUserHTML(user.role)}
                    </span>
                </td>
                <td>
                    <span class="status-badge ${
                        user.is_active ? "status-active" : "status-inactive"
                    }">
                        ${user.is_active ? "Active" : "Inactive"}
                    </span>
                </td>
            </tr>
        `).join("");

    } catch (error) {
        usersTable.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-danger">
                    ${escapeUserHTML(error.message)}
                </td>
            </tr>`;
    }
}

createUserForm.addEventListener("submit", async event => {
    event.preventDefault();

    const userData = {
        full_name: document.getElementById("fullName").value.trim(),
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value,
        role: document.getElementById("role").value,
        phone: document.getElementById("phone").value.trim() || null
    };

    createUserButton.disabled = true;
    createUserButton.textContent = "Creating...";

    try {
        await userAPI("/users/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(userData)
        });

        formMessage.textContent = "User created successfully.";
        formMessage.className = "text-success";

        createUserForm.reset();
        await loadUsers();

    } catch (error) {
        formMessage.textContent = error.message;
        formMessage.className = "text-danger";

    } finally {
        createUserButton.disabled = false;
        createUserButton.innerHTML =
            '<i class="bi bi-person-plus"></i> Create User';
    }
});

document.getElementById("refreshUsers").addEventListener("click", loadUsers);

loadUsers();