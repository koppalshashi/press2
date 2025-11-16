const API_URL = 'http://localhost:3000/api';

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    loadCategoriesForFilter();
loadBooksWithFilters();

    setupEventListeners();
});


async function loadCategoriesForFilter() {
  try {
    const res = await fetch(`${API_URL}/categories`);
    const data = await res.json();
    const container = document.createElement('div');
    container.className = 'filter-row';
    container.innerHTML = `
      <label>Category</label>
      <select id="filterCategory"><option value="">All</option></select>
      <label>Min</label><input id="filterMin" type="number" placeholder="min" />
      <label>Max</label><input id="filterMax" type="number" placeholder="max" />
      <button id="applyFilters" class="btn-secondary">Apply</button>
    `;
    document.querySelector('.books-section').insertBefore(container, document.getElementById('loadingSpinner'));

    const sel = container.querySelector('#filterCategory');
    if (data.categories) data.categories.forEach(c => {
      const o = document.createElement('option');
      o.value = c.slug;
      o.textContent = c.name;
      sel.appendChild(o);
    });

    container.querySelector('#applyFilters').addEventListener('click', () => {
      const category = sel.value;
      const minPrice = container.querySelector('#filterMin').value;
      const maxPrice = container.querySelector('#filterMax').value;
      loadBooksWithFilters({ category, minPrice, maxPrice });
    });
  } catch (err) {
    console.error('Error loading filter categories', err);
  }
}

// replace loadBooks() calls to use loadBooksWithFilters by default
async function loadBooksWithFilters({ page = 1, limit = 12, category, minPrice, maxPrice, search } = {}) {
  const qs = new URLSearchParams();
  qs.set('page', page);
  qs.set('limit', limit);
  if (category) qs.set('category', category);
  if (minPrice) qs.set('minPrice', minPrice);
  if (maxPrice) qs.set('maxPrice', maxPrice);
  if (search) qs.set('search', search);

  const loadingSpinner = document.getElementById('loadingSpinner');
  loadingSpinner.style.display = 'none';

  try {
    const res = await fetch(`${API_URL}/books?${qs.toString()}`);
    const data = await res.json();
    if (data.books && data.books.length > 0) {
      displayBooks(data.books);
    } else {
      document.getElementById('booksGrid').style.display = 'none';
      document.getElementById('emptyState').style.display = 'block';
    }
    // TODO: add load more button / pagination UI using data.totalPages
  } catch (err) {
    console.error('Error loading books with filters', err);
    loadingSpinner.textContent = 'Error loading books.';
  }
}



function checkAuth() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || 'null');

    if (token && user) {
        document.getElementById('authLinks').style.display = 'none';
        document.getElementById('userLinks').style.display = 'flex';
        document.getElementById('userName').textContent = `Hello, ${user.name}`;
        document.getElementById('accountLink').style.display = 'block';

        if (user.role === 'admin') {
            document.getElementById('adminLink').style.display = 'block';
        }
    }
}


function setupEventListeners() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    }

    const searchBtn = document.getElementById('searchBtn');
    const searchInput = document.getElementById('searchInput');

    searchBtn.addEventListener('click', performSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            performSearch();
        }
    });
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
}

async function loadBooks() {
    const loadingSpinner = document.getElementById('loadingSpinner');
    const booksGrid = document.getElementById('booksGrid');
    const emptyState = document.getElementById('emptyState');

    try {
        const response = await fetch(`${API_URL}/books`);
        const data = await response.json();

        loadingSpinner.style.display = 'none';

        if (data.books && data.books.length > 0) {
            displayBooks(data.books);
            booksGrid.style.display = 'grid';
        } else {
            emptyState.style.display = 'block';
        }
    } catch (error) {
        console.error('Error loading books:', error);
        loadingSpinner.textContent = 'Error loading books. Please try again.';
    }
}

function displayBooks(books) {
    const booksGrid = document.getElementById('booksGrid');
    booksGrid.innerHTML = '';

    books.forEach(book => {
        const bookCard = createBookCard(book);
        booksGrid.appendChild(bookCard);
    });
}

function createBookCard(book) {
    const card = document.createElement('div');
    card.className = 'book-card';

    const coverImage = book.cover_image || 'https://via.placeholder.com/250x300?text=No+Cover';

    card.innerHTML = `
        <img src="${coverImage}" alt="${book.title}" class="book-cover" onerror="this.src='https://via.placeholder.com/250x300?text=No+Cover'">
        <h3>${book.title}</h3>
        <p class="book-author">by ${book.author}</p>
        <p class="book-price">$${parseFloat(book.price).toFixed(2)}</p>
        <div class="book-actions">
<button class="btn-secondary" onclick="previewBook('${book._id}')">Preview</button>
<button class="btn-primary" onclick="handleBuyClick('${book._id}')">Buy Now</button>
<button class="btn-secondary cart-btn" data-id="${book._id}">Add to Cart</button>

        </div>
    `;

    return card;
}

function previewBook(bookId) {
    window.location.href = `/book.html?id=${bookId}`;
}

function handleBuyClick(bookId) {
    const token = localStorage.getItem('token');

    if (!token) {
        localStorage.setItem('redirectAfterLogin', `/book.html?id=${bookId}`);
        window.location.href = '/login.html';
    } else {
        window.location.href = `/book.html?id=${bookId}`;
    }
}

function performSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchTerm = searchInput.value.toLowerCase().trim();

    if (!searchTerm) {
        loadBooks();
        return;
    }

    fetch(`${API_URL}/books`)
        .then(response => response.json())
        .then(data => {
            const filteredBooks = data.books.filter(book =>
                book.title.toLowerCase().includes(searchTerm) ||
                book.author.toLowerCase().includes(searchTerm)
            );

            const booksGrid = document.getElementById('booksGrid');
            const emptyState = document.getElementById('emptyState');

            if (filteredBooks.length > 0) {
                displayBooks(filteredBooks);
                booksGrid.style.display = 'grid';
                emptyState.style.display = 'none';
            } else {
                booksGrid.style.display = 'none';
                emptyState.style.display = 'block';
                emptyState.innerHTML = '<p>No books found matching your search.</p>';
            }
        })
        .catch(error => {
            console.error('Error searching books:', error);
        });
}


// ------------------ ADD TO CART ------------------
// CORRECTED ADD TO CART HANDLER
document.addEventListener("click", function (e) {
    if (e.target.classList.contains("cart-btn")) {

        const bookId = e.target.getAttribute("data-id");

        // Get book card element
        const card = e.target.closest(".book-card");

        // FIXED TITLE SELECTOR
        const title = card.querySelector("h3").textContent;

        const author = card.querySelector(".book-author")
            .textContent.replace("by ", "");

        const price = parseFloat(
            card.querySelector(".book-price").textContent.replace("$", "")
        );

        const coverImage = card.querySelector("img").src;

        let cart = JSON.parse(localStorage.getItem("cart") || "[]");

        if (cart.find(item => item.id === bookId)) {
            alert("Already in cart!");
            return;
        }

        cart.push({
            id: bookId,
            title,
            author,
            price,
            coverImage,
            quantity: 1
        });

        localStorage.setItem("cart", JSON.stringify(cart));
        alert("Book added to cart!");
    }
});


function addToCartFromHome(book) {
    let cart = JSON.parse(localStorage.getItem("cart") || "[]");

    // Check duplicates
    if (cart.find(item => item.id === book.id)) {
        alert("This book is already in your cart!");
        return;
    }

    cart.push({
        id: book.id,
        title: book.title,
        author: book.author,
        price: book.price,
        coverImage: book.cover_image,
        quantity: 1
    });

    localStorage.setItem("cart", JSON.stringify(cart));

    alert("Book added to cart!");
}
