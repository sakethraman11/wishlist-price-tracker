function isLoggedIn() {
    return localStorage.getItem('token') !== null;
}

function redirectIfLoggedIn() {
    if (isLoggedIn()) {
        window.location.href = 'dashboard.html';
    }
}

function requireAuth() {
    if (!isLoggedIn()) {
        window.location.href = 'login.html';
    }
}

function logout() {
    localStorage.removeItem('token');
    window.location.href = 'index.html';
}

function showMessage(elementId, message, isError = false) {
    const messageDiv = document.getElementById(elementId);
    messageDiv.textContent = message;
    messageDiv.className = isError ? 'error' : 'success';
}

if (document.getElementById('loginForm')) {
    redirectIfLoggedIn();
    
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        try {
            const data = await authAPI.login(email, password);
            
            if (data.access_token) {
                localStorage.setItem('token', data.access_token);
                window.location.href = 'dashboard.html';
            } else {
                showMessage('message', 'Login failed. Please try again.', true);
            }
        } catch (error) {
            showMessage('message', 'Login failed. Please check your credentials.', true);
        }
    });
}

if (document.getElementById('registerForm')) {
    redirectIfLoggedIn();
    
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        if (password !== confirmPassword) {
            showMessage('message', 'Passwords do not match!', true);
            return;
        }
        
        try {
            const data = await authAPI.register(email, password);
            
            if (data.access_token) {
                localStorage.setItem('token', data.access_token);
                window.location.href = 'dashboard.html';
            } else if (data.detail) {
                showMessage('message', data.detail, true);
            }
        } catch (error) {
            showMessage('message', 'Registration failed. Email might already be registered.', true);
        }
    });
}
