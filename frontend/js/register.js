const registerUser = async (userData) => {
  try {
    const res = await fetch("http://localhost:5000/register", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify(userData),
    });

    const data = await res.json();

    if (!res.ok) {
      return { error: data.error || "Registration failed" };
    }

    return data;
  } catch (err) {
    console.log("error: ", err);
    return { error: "Network error. Please try again." };
  }
};

async function handleRegister() {
  const userNameInput = document.getElementById("user-name");
  const passwordInput = document.getElementById("password");
  const confirmPasswordInput = document.getElementById("confirm-password");
  const userImageInput = document.getElementById("user-image");

  const userName = userNameInput.value.trim();
  const password = passwordInput.value;
  const confirmPassword = confirmPasswordInput.value;
  const userImage = userImageInput.value.trim() || "./assets/user-placeholder-image.jpg";

  const errorElement = document.getElementById("register-error");
  const errorMessage = document.getElementById("error-message");
  const successElement = document.getElementById("register-success");

  // Hide previous messages
  errorElement.classList.add("hidden");
  successElement.classList.add("hidden");

  // Validation
  if (!userName || !password || !confirmPassword) {
    errorMessage.textContent = "Please fill in all required fields";
    errorElement.classList.remove("hidden");
    return;
  }

  if (password !== confirmPassword) {
    errorMessage.textContent = "Passwords do not match";
    errorElement.classList.remove("hidden");
    return;
  }

  if (password.length < 4) {
    errorMessage.textContent = "Password must be at least 4 characters";
    errorElement.classList.remove("hidden");
    return;
  }

  const userData = {
    userName,
    password,
    userImage,
  };

  const result = await registerUser(userData);

  if (result.error) {
    errorMessage.textContent = result.error;
    errorElement.classList.remove("hidden");
  } else {
    successElement.classList.remove("hidden");

    // Redirect to login page after 2 seconds
    setTimeout(() => {
      window.location.href = "/login.html";
    }, 2000);
  }
}
