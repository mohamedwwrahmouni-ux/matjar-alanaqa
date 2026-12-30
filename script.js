const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/1zXkKJKeVw5YdvRzS0i9BemtCselP61UhTF15FgbwMDs/export?format=csv&gid=0";


let products = [];
let cart = [];

async function loadProductsFromSheet() {
  try {
    const res = await fetch(SHEET_CSV_URL);
    const text = await res.text();
    const rows = text.trim().split("\n").slice(1);

    products = rows
      .map((row) => {
        const cols = row.split(",").map((c) => c.replace(/^"|"$/g, "").trim());
        if (cols.length < 5) return null;
        return {
          id: Number(cols[0]),
          name: cols[1],
          category: cols[2],
          price: Number(cols[3]),
          image: cols[4]
        };
      })
      .filter(Boolean);

    if (typeof applyFilters === "function") {
      applyFilters();
    }
  } catch (err) {
    console.error("Error", err);
  }
}

loadProductsFromSheet();

let currentCategory = "all";
let currentSearch = "";

function filterProducts(category, btn) {
  currentCategory = category;
  document.querySelectorAll(".filters button").forEach((b) => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  applyFilters();
}

function applyFilters() {
  const container = document.getElementById("products-container");
  if (!container) return;

  const q = currentSearch.trim().toLowerCase();
  const filtered = products.filter((p) => {
    const matchCategory = currentCategory === "all" || p.category === currentCategory;
    const matchSearch = !q || String(p.name).toLowerCase().includes(q);
    return matchCategory && matchSearch;
  });

  container.innerHTML = filtered.map((product) => `
    <div class="product-card">
      <img src="${product.image}" alt="${product.name}">
      <div class="product-info">
        <h3>${product.name}</h3>
        <p class="price">${product.price} درهم</p>
        <button class="add-btn" onclick="addToCart(${product.id})">أضف إلى السلة</button>
      </div>
    </div>
  `).join("");
}

document.getElementById("searchInput")?.addEventListener("input", (e) => {
  currentSearch = e.target.value;
  applyFilters();
});

function addToCart(id) {
    const product = products.find(p => p.id === id);
    const existing = cart.find(item => item.id === id);

    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ ...product, qty: 1 });
    }
    updateCartUI();
}

function removeFromCart(id) {
    cart = cart.filter(item => item.id !== id);
    updateCartUI();
}

function updateCartUI() {
    const countEl = document.getElementById("cart-count");
    const totalEl = document.getElementById("cart-total");
    const itemsEl = document.getElementById("cart-items");

    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    countEl.textContent = totalQty;
    totalEl.textContent = totalPrice;

    if (cart.length === 0) {
        itemsEl.innerHTML = "<p>السلة فارغة حالياً.</p>";
        return;
    }

    itemsEl.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div>
                <strong>${item.name}</strong>
                <div>الكمية: ${item.qty} × ${item.price} درهم</div>
            </div>
            <button class="remove-btn" onclick="removeFromCart(${item.id})">حذف</button>
        </div>
    `).join("");
}

function toggleCart() {
    document.getElementById("cart-modal").classList.toggle("hidden");
}

function checkoutWhatsApp() {
    if (cart.length === 0) {
        alert("أضف منتجاً واحداً على الأقل قبل إتمام الطلب.");
        return;
    }

    const name = document.getElementById("customer-name")?.value.trim() || "";
    const city = document.getElementById("customer-city")?.value.trim() || "";
    const address = document.getElementById("customer-address")?.value.trim() || "";
    const customerPhone = document.getElementById("customer-phone")?.value.trim() || "";

    if (!name || !city || !address || !customerPhone) {
        alert("املأ الاسم والمدينة والعنوان ورقم الهاتف أولاً.");
        return;
    }

    const phone = "212774909220";
    let message = "مرحباً، أريد إتمام الطلب التالي (الدفع عند الاستلام):\n\n";
    message += `الاسم: ${name}\n`;
    message += `المدينة: ${city}\n`;
    message += `العنوان: ${address}\n`;
    message += `الهاتف: ${customerPhone}\n\n`;

    let total = 0;
    cart.forEach(item => {
        const subtotal = item.price * item.qty;
        total += subtotal;
        message += `- ${item.name} (${item.qty}) = ${subtotal} درهم\n`;
    });

    message += `\nالمجموع الكلي: ${total} درهم`;

    window.location.href = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}


applyFilters();
updateCartUI();
