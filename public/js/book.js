// Load dynamic API URL from config.js
const API = window.API_URL;

document.addEventListener("DOMContentLoaded", () => {
    checkAuth();
    loadBookDetails();
    setupEventListeners();
});

/* -----------------------------
   AUTH CHECK
------------------------------ */
function checkAuth() {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (token && user) {
        document.getElementById("authLinks").style.display = "none";
        document.getElementById("userLinks").style.display = "flex";
        document.getElementById("userName").textContent = `Hello, ${user.name}`;

        if (user.role === "admin") {
            document.getElementById("adminLink").style.display = "block";
        }
    }
}

/* -----------------------------
   EVENT LISTENERS
------------------------------ */
function setupEventListeners() {
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) logoutBtn.addEventListener("click", logout);

    const buyBtn = document.getElementById("buyBtn");
    if (buyBtn) buyBtn.addEventListener("click", handlePurchase);

    const cartBtn = document.getElementById("cartBtn");
    if (cartBtn) cartBtn.addEventListener("click", addToCart);

    const searchBtn = document.getElementById("searchBtn");
    const searchInput = document.getElementById("searchInput");

    searchBtn.addEventListener("click", () => {
        const term = searchInput.value.trim();
        if (term) window.location.href = `/?search=${encodeURIComponent(term)}`;
    });

    searchInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            const term = searchInput.value.trim();
            if (term) window.location.href = `/?search=${encodeURIComponent(term)}`;
        }
    });
}

/* -----------------------------
   LOGOUT
------------------------------ */
function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/";
}

/* -----------------------------
   LOAD BOOK DETAILS
------------------------------ */
async function loadBookDetails() {
    const urlParams = new URLSearchParams(window.location.search);
    const bookId = urlParams.get("id");

    if (!bookId) return showError();

    try {
        const res = await fetch(`${API}/books/${bookId}`);

        if (!res.ok) throw new Error("Book not found");

        const data = await res.json();

        document.getElementById("loadingSpinner").style.display = "none";
        document.getElementById("bookDetails").style.display = "block";

        displayBookDetails(data.book);
    } catch (err) {
        console.error("Error loading book:", err);
        showError();
    }
}

/* -----------------------------
   DISPLAY BOOK DATA
------------------------------ */
function displayBookDetails(book) {
    document.getElementById("bookTitle").textContent = book.title;
    document.getElementById("bookAuthor").textContent = book.author;
    document.getElementById("bookPrice").textContent = `$${parseFloat(book.price).toFixed(2)}`;
    document.getElementById("bookDescription").textContent =
        book.description || "No description available.";

    const cover = document.getElementById("bookCover");
    cover.src = book.cover_image || "https://via.placeholder.com/400x600?text=No+Cover";
    cover.onerror = () => (cover.src = "https://via.placeholder.com/400x600?text=No+Cover");

    const previewGrid = document.getElementById("previewImages");
    const noPreview = document.getElementById("noPreview");

    if (book.preview_images?.length) {
        previewGrid.innerHTML = "";
        book.preview_images.forEach((imgURL, index) => {
            const img = document.createElement("img");
            img.src = imgURL;
            img.alt = `Preview ${index + 1}`;
            img.classList.add("preview-image");
            img.onerror = () => (img.src = "https://via.placeholder.com/400x600?text=Unavailable");
            previewGrid.appendChild(img);
        });
    } else {
        noPreview.style.display = "block";
    }
}

/* -----------------------------
   BUY NOW
------------------------------ */
function handlePurchase() {
    const token = localStorage.getItem("token");
    const urlParams = new URLSearchParams(window.location.search);
    const bookId = urlParams.get("id");

    if (!token) {
        localStorage.setItem("redirectAfterLogin", `/book.html?id=${bookId}`);
        window.location.href = "/login.html";
        return;
    }

    // Temporary Razorpay link
    window.location.href = "https://rzp.io/i/your-test-link";
}

/* -----------------------------
   ADD TO CART
------------------------------ */
function addToCart() {
    const bookId = new URLSearchParams(window.location.search).get("id");

    const cart = JSON.parse(localStorage.getItem("cart") || "[]");

    if (cart.some((item) => item.id === bookId)) {
        return alert("This book is already in your cart!");
    }

    cart.push({
        id: bookId,
        title: document.getElementById("bookTitle").textContent,
        author: document.getElementById("bookAuthor").textContent,
        price: parseFloat(document.getElementById("bookPrice").textContent.replace("$", "")),
        coverImage: document.getElementById("bookCover").src,
        quantity: 1,
    });

    localStorage.setItem("cart", JSON.stringify(cart));

    alert("Book added to cart!");
}

/* -----------------------------
   SHOW ERROR
------------------------------ */
function showError() {
    document.getElementById("loadingSpinner").style.display = "none";
    document.getElementById("errorState").style.display = "block";
}
