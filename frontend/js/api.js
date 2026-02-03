const API_URL = 'http://localhost:8000';

// Helper function to get auth token
function getToken() {
    return localStorage.getItem('token');
}

// Helper function to make authenticated requests
async function fetchWithAuth(url, options = {}) {
    const token = getToken();
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };
    
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(url, {
        ...options,
        headers
    });
    
    if (response.status === 401) {
        // Token expired or invalid
        localStorage.removeItem('token');
        window.location.href = 'login.html';
        return;
    }
    
    return response;
}

// Auth API
const authAPI = {
    async register(email, password) {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        return response.json();
    },
    
    async login(email, password) {
        const formData = new URLSearchParams();
        formData.append('username', email);
        formData.append('password', password);
        
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData
        });
        return response.json();
    }
};

// Products API
const productsAPI = {
    async getAll() {
        const response = await fetchWithAuth(`${API_URL}/products`);
        return response.json();
    },
    
    async getOne(id) {
        const response = await fetchWithAuth(`${API_URL}/products/${id}`);
        return response.json();
    },
    
    async create(productData) {
        const response = await fetchWithAuth(`${API_URL}/products`, {
            method: 'POST',
            body: JSON.stringify(productData)
        });
        return response.json();
    },
    
    async updatePrice(id, price) {
        const response = await fetchWithAuth(`${API_URL}/products/${id}/price`, {
            method: 'PATCH',
            body: JSON.stringify({ price })
        });
        return response.json();
    },
    
    async delete(id) {
        const response = await fetchWithAuth(`${API_URL}/products/${id}`, {
            method: 'DELETE'
        });
        return response.json();
    }
};