const API = window.API_URL;

let isEditMode = false;
let editingBookId = null;

document.addEventListener('DOMContentLoaded', () => {
    checkAdminAuth();
    loadCategoriesDropdown();      // For the add-book form
    loadCategoriesForAdminFilters(); // For the table filter
    loadBooks();  
    setupEventListeners();
});

/* ------------------------------
   AUTH CHECK
--------------------------------*/
function checkAdminAuth() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || 'null');

    if (!token || !user || user.role !== 'admin') {
        alert('Admin access required');
        window.location.href = '/login.html';
        return;
    }

    document.getElementById('userName').textContent = `Hello, ${user.name}`;
}

/* ------------------------------
   LOAD CATEGORIES (Add Book Form)
--------------------------------*/
async function loadCategoriesDropdown() {
    const res = await fetch(`${API_URL}/categories`);
    const data = await res.json();

    const select = document.getElementById("category");
    select.innerHTML = `<option value="">Select category</option>`;

    data.categories.forEach(cat => {
        const opt = document.createElement("option");
        opt.value = cat.slug;
        opt.textContent = cat.name;
        select.appendChild(opt);
    });
}

/* ------------------------------
   ADD NEW CATEGORY
--------------------------------*/
document.getElementById("addCategoryBtn").addEventListener("click", async (e) => {
    e.preventDefault();
    const name = prompt("Enter new category name:");
    if (!name) return;

    const slug = name.toLowerCase().replace(/\s+/g, "-");
    const token = localStorage.getItem("token");

    const res = await fetch(`${API_URL}/categories`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ name, slug })
    });

    const data = await res.json();

    if (res.ok) {
        alert("Category added!");
        loadCategoriesDropdown();
        loadCategoriesForAdminFilters();
    } else {
        alert(data.error || "Error adding category");
    }
});

/* ------------------------------
   EVENT LISTENERS
--------------------------------*/
function setupEventListeners() {
    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('toggleFormBtn').addEventListener('click', toggleForm);
    document.getElementById('bookForm').addEventListener('submit', handleFormSubmit);
    document.getElementById('cancelBtn').addEventListener('click', resetForm);

    document.getElementById('previewImages').addEventListener('change', (e) => {
        if (e.target.files.length > 4) {
            alert('Maximum 4 preview images allowed');
            e.target.value = '';
        }
    });

    document.getElementById("adminApplyFilter").addEventListener("click", () => {
        const filters = {
            category: document.getElementById("adminFilterCategory").value,
            search: document.getElementById("adminFilterSearch").value,
            minPrice: document.getElementById("adminFilterMin").value,
            maxPrice: document.getElementById("adminFilterMax").value
        };
        loadBooks(filters);
    });

    // Delegation for Edit / Delete buttons
    document.getElementById('booksTableBody').addEventListener('click', (e) => {
        const edit = e.target.closest('.edit-btn');
        const del = e.target.closest('.delete-btn');

        if (edit) editBook(edit.dataset.id);
        if (del) deleteBook(del.dataset.id);
    });
}

/* ------------------------------
   LOGOUT
--------------------------------*/
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
}

/* ------------------------------
   SHOW/HIDE ADD FORM
--------------------------------*/
function toggleForm() {
    const form = document.getElementById('addBookForm');
    const toggleBtn = document.getElementById('toggleFormBtn');
    const isHidden = form.style.display === 'none' || form.style.display === '';

    form.style.display = isHidden ? 'block' : 'none';
    toggleBtn.textContent = isHidden ? 'Hide Form' : 'Show Form';

    if (!isHidden) resetForm();
}

/* ------------------------------
   LOAD BOOKS (WITH FILTERS)
--------------------------------*/
async function loadBooks(filters = {}) {
    let qs = new URLSearchParams(filters).toString();
    const loading = document.getElementById('loadingSpinner');
    const table = document.getElementById('booksTable');
    const empty = document.getElementById('emptyState');

    try {
        const res = await fetch(`${API_URL}/books?${qs}`);
        const data = await res.json();

        loading.style.display = 'none';

        if (data.books.length) {
            displayBooks(data.books);
            table.style.display = 'block';
            empty.style.display = 'none';
        } else {
            table.style.display = 'none';
            empty.style.display = 'block';
        }
    } catch (err) {
        console.error('Error loading books:', err);
        loading.textContent = "Error loading books";
    }
}

/* ------------------------------
   DISPLAY BOOK ROWS
--------------------------------*/
function displayBooks(books) {
    const tbody = document.getElementById('booksTableBody');
    tbody.innerHTML = '';

    books.forEach(book => {
        const row = document.createElement('tr');
        const id = book._id;


        row.innerHTML = `
            <td><img src="${book.cover_image}" width="50"/></td>
            <td>${book.title}</td>
            <td>${book.author}</td>
            <td>$${parseFloat(book.price).toFixed(2)}</td>
            <td>
                <button class="btn-secondary edit-btn" data-id="${id}">Edit</button>
                <button class="btn-danger delete-btn" data-id="${id}">Delete</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

/* ------------------------------
   EDIT BOOK
--------------------------------*/
async function editBook(bookId) {
    try {
        const res = await fetch(`${API_URL}/books/${bookId}`);
        const data = await res.json();

        if (!res.ok) return alert("Book not found");

        const book = data.book;

        isEditMode = true;
        editingBookId = bookId;

        document.getElementById('title').value = book.title;
        document.getElementById('author').value = book.author;
        document.getElementById('price').value = book.price;
        document.getElementById('description').value = book.description;
        document.getElementById('category').value = book.category;

        document.getElementById('addBookForm').style.display = "block";
        document.getElementById('toggleFormBtn').textContent = "Hide Form";
        document.getElementById('submitBtn').textContent = "Update Book";

        window.scrollTo({ top: 0, behavior: "smooth" });

    } catch (err) {
        console.error("Edit error:", err);
        alert("Error loading book details");
    }
}

/* ------------------------------
   DELETE BOOK
--------------------------------*/
async function deleteBook(bookId) {
    if (!confirm("Are you sure?")) return;

    const token = localStorage.getItem('token');

    const res = await fetch(`${API_URL}/books/${bookId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
    });

    const data = await res.json();
    if (res.ok) {
        alert("Deleted");
        loadBooks();
    } else {
        alert(data.error);
    }
}

/* ------------------------------
   ADD / UPDATE BOOK
--------------------------------*/
async function handleFormSubmit(e) {
    e.preventDefault();

    const formData = new FormData();
    formData.append('title', document.getElementById('title').value);
    formData.append('author', document.getElementById('author').value);
    formData.append('price', document.getElementById('price').value);
    formData.append('description', document.getElementById('description').value);
    formData.append('category', document.getElementById('category').value);

    const cover = document.getElementById('coverImage').files[0];
    if (cover) formData.append('coverImage', cover);

    const previews = document.getElementById('previewImages').files;
    for (let i = 0; i < previews.length; i++) 
        formData.append('previewImages', previews[i]);

    const token = localStorage.getItem('token');
    const url = isEditMode ? `${API_URL}/books/${editingBookId}` : `${API_URL}/books`;
    const method = isEditMode ? "PUT" : "POST";

    const res = await fetch(url, {
        method,
        headers: { "Authorization": `Bearer ${token}` },
        body: formData
    });

    const data = await res.json();

    if (res.ok) {
        alert(data.message);
        resetForm();
        loadBooks();
    } else {
        alert(data.error);
    }
}

/* ------------------------------
   RESET FORM
--------------------------------*/
function resetForm() {
    isEditMode = false;
    editingBookId = null;
    document.getElementById('bookForm').reset();
    document.getElementById('submitBtn').textContent = "Add Book";
    document.getElementById('addBookForm').style.display = "none";
    document.getElementById('toggleFormBtn').textContent = "Show Form";
}

/* ------------------------------
   LOAD CATEGORIES FOR FILTER BAR
--------------------------------*/
async function loadCategoriesForAdminFilters() {
    const res = await fetch(`${API_URL}/categories`);
    const data = await res.json();

    const select = document.getElementById("adminFilterCategory");
    select.innerHTML = `<option value="">All</option>`;

    data.categories.forEach(cat => {
        const opt = document.createElement("option");
        opt.value = cat.slug;
        opt.textContent = cat.name;
        select.appendChild(opt);
    });
}
