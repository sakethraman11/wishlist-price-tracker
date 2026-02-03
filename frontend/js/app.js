// Dashboard functionality
if (window.location.pathname.includes('dashboard.html')) {
    requireAuth();
    loadDashboard();
}

async function loadDashboard() {
    try {
        const products = await productsAPI.getAll();
        displayProducts(products);
    } catch (error) {
        console.error('Failed to load products:', error);
        document.getElementById('productsContainer').innerHTML = '<p>Failed to load products. Please refresh.</p>';
    }
}

function displayProducts(products) {
    const container = document.getElementById('productsContainer');
    
    if (products.length === 0) {
        container.innerHTML = '<p style="text-align: center; grid-column: 1/-1;">No products yet. Add your first product!</p>';
        return;
    }
    
    container.innerHTML = products.map(product => `
        <div class="product-card">
            <h3>${product.name}</h3>
            <p style="color: #777; font-size: 0.9em; word-break: break-all;">${product.url}</p>
            
            <div class="price ${product.current_price ? '' : 'price-drop'}" style="margin: 15px 0;">
                ${product.current_price ? '$' + product.current_price : 'No price yet'}
            </div>
            
            ${product.target_price ? `<p>🎯 Target: $${product.target_price}</p>` : ''}
            
            <div style="margin-top: 15px;">
                <button onclick="updatePrice(${product.id})" class="btn btn-small btn-primary">Update Price</button>
                <button onclick="viewProduct(${product.id})" class="btn btn-small btn-secondary">View Details</button>
                <button onclick="deleteProduct(${product.id})" class="btn btn-small" style="background: #e74c3c; color: white;">Delete</button>
            </div>
        </div>
    `).join('');
}

function showAddProductModal() {
    document.getElementById('addProductModal').style.display = 'block';
}

function hideAddProductModal() {
    document.getElementById('addProductModal').style.display = 'none';
   ocument.getElementById('addProductForm').reset();
    document.getElementById('addMessage').textContent = '';
}

if (document.getElementById('addProductForm')) {
    document.getElementById('addProductForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const productData = {
            url: document.getElementById('productUrl').value,
            name: document.getElementById('productName').value,
            target_price: parseFloat(document.getElementById('targetPrice').value) || null
        };
        
        try {
            const product = await productsAPI.create(productData);
            
            // Set initial price
            const currentPrice = parseFloat(document.getElementById('currentPrice').value);
            if (currentPrice) {
                await productsAPI.updatePrice(product.id, currentPrice);
            }
            
            // Just reload the page - simplest and most reliable
            window.location.reload();
            
        } catch (error) {
            console.error('Error adding product:', error);
            showMessage('addMessage', 'Failed to add product. Please try again.', true);
        }
    });
}

async function updatePrice(productId) {
    const newPrice = prompt('Enter new price:');
    if (newPrice) {
        try {
            await productsAPI.updatePrice(productId, parseFloat(newPrice));
            window.location.reload();
        } catch (error) {
            alert('Failed to update price.');
        }
    }
}

async function deleteProduct(productId) {
    if (confirm('Are you sure you want to delete this product?')) {
        try {
            await productsAPI.delete(productId);
            window.location.reload();
        } catch (error) {
            alert('Failed to delete product.');
        }
    }
}

function viewProduct(productId) {
    window.location.href = `product.html?id=${productId}`;
}
