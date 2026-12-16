const API_BASE_URL = window.location.hostname === "127.0.0.1" ||
                     window.location.hostname === "localhost"
    ? "http://127.0.0.1:8000"
    : "https://courtflow-api.vercel.app";

const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const loginButton = document.getElementById("loginButton");

const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");


// Password visibility toggle
togglePassword.addEventListener("click", () => {
    const isPassword = passwordInput.type === "password";

    passwordInput.type = isPassword ? "text" : "password";

    togglePassword.innerHTML = isPassword
        ? '<i class="bi bi-eye-slash"></i>'
        : '<i class="bi bi-eye"></i>';
});


// Login form submission
loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    loginError.textContent = "";

    loginButton.disabled = true;
    loginButton.innerHTML = "Signing in...";

    const email = document.getElementById("email").value.trim();
    const password = passwordInput.value;

    const formData = new URLSearchParams();

    formData.append("username", email);
    formData.append("password", password);

    try {

        // Step 1: Authenticate user
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Invalid email or password");
        }

        // Step 2: Retrieve access token
        const accessToken = data.access_token;

        if (!accessToken) {
            throw new Error("Authentication token was not received");
        }

        // Step 3: Verify authenticated user
        const userResponse = await fetch(`${API_BASE_URL}/auth/me`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${accessToken}`
            }
        });

        if (!userResponse.ok) {
            throw new Error("Unable to retrieve user information");
        }

        // Declare user before using it
        const user = await userResponse.json();

        // Step 4: Validate role
        const allowedRoles = ["admin", "clerk", "judge", "lawyer"];

        if (!allowedRoles.includes(user.role)) {
            throw new Error("Your account does not have a valid role");
        }

        // Step 5: Save session
        sessionStorage.setItem("access_token", accessToken);
        sessionStorage.setItem("user", JSON.stringify(user));

        // Step 6: Redirect to dashboard
        window.location.replace("index.html");

    } catch (error) {

        loginError.textContent = error.message;

    } finally {

        loginButton.disabled = false;

        loginButton.innerHTML =
            'Sign In <i class="bi bi-arrow-right"></i>';

    }

});