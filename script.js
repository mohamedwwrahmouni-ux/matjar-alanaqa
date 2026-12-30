const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/1zXkKJKeVw5YdvRzS0i9BemtCselP61UhTF15FgbwMDs/export?format=csv&gid=0";

let products = [];
let cart = [];
let currentCategory = "all";
let currentSearch = "";
let activeProductSlug = getProductParamFromUrl();

function getProductParamFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const val = params.get("product");
  return val ? val.trim().toLowerCase() : "";
}

function setProductParamInUrl(slugOrId) {
  const url = new URL(window.location.href);
  if (slugOrId) {
    url.searchParams.set("product", slugOrId);
  } else {
    url.searchParams.delete("product");
  }
  window.history.replaceState({}, "", url.toString());
  activeProductSlug = slugOrId ? String(slugOrId).toLowerCase() : "";
}

function slugifyName(name) {
  return String(name || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]/gu, "");
}

function getProductShareUrl(product) {
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const slug = slugifyName(product.name) || product.id;
  return `${baseUrl}?product=${encodeURIComponent(slug)}`;
}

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
          category: cols[2].toLowerCase(),
          price: Number(cols[3]),
          image: cols[4]
        };
      })
      .filter(Boolean);

    applyFilters();
  } catch (err) {
    console.error("Error", err);
  }
}

loadProductsFromSheet();

function filterProducts(category, btn) {
  activeProductSlug = "";
  setProductParamInUrl("");
  currentCategory = category;
  document.querySelectorAll(".filters button").forEach((b) => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  applyFilters();
}

function showAllProducts() {
  activeProductSlug = "";
  setProductParamInUrl("");
  currentCategory = "all";
  applyFilters();
}

function copyProductLink(id, btnEl) {
  const product = products.find((p) => p.id === id);
  if (!product) return;
  const shareUrl = getProductShareUrl(product);

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(shareUrl).then(() => {
      if (btnEl) {
        const oldText = btnEl.textContent;
        btnEl.textContent = "تم النسخ";
        setTimeout(() => { btnEl.textContent = oldText; }, 1500);
      }
    }).catch(() => prompt("انسخ رابط المنتج:", shareUrl));
  } else {
    prompt("انسخ رابط المنتج:", shareUrl);
  }
}

function applyFilters() {
  const container = document.getElementById("products-container");
  if (!container) return;

  const q = currentSearch.trim().toLowerCase();
  let filtered = products;
  let matchedSingle = false;

  if (activeProductSlug) {
    const byIdOrSlug = products.filter((p) => {
      const slug = slugifyName(p.name);
      return String(p.id) === activeProductSlug || slug === activeProductSlug || String(p.name).toLowerCase() === activeProductSlug;
    });
    if (byIdOrSlug.length > 0) {
      filtered = byIdOrSlug;
      matchedSingle = true;
    }
  }

  if (!matchedSingle) {
    filtered = products.filter((p) => {
      const matchCategory = currentCategory === "all" || p.category === currentCategory;
      const matchSearch = !q || String(p.name).toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }

  const resetBanner = matchedSingle
    ? `<div style="grid-column: 1 / -1; margin-bottom: 10px;">
         <button type="button" onclick="showAllProducts()" style="padding: 8px 14px; cursor: pointer;">عرض كل المنتجات</button>
       </div>`
    : "";

  container.innerHTML = resetBanner + filtered.map((product) => `
    <div class="product-card">
      <img src="${product.image}" alt="${product.name}">
      <div class="product-info">
        <h3>${product.name}</h3>
        <p class="price">${product.price} درهم</p>
        <button class="add-btn" onclick="addToCart(${product.id})">أضف إلى السلة</button>
        <button type="button" class="share-btn" onclick="copyProductLink(${product.id}, this)">نسخ رابط المنتج</button>
      </div>
    </div>
  `).join("");
}

document.getElementById("searchInput")?.addEventListener("input", (e) => {
  activeProductSlug = "";
  setProductParamInUrl("");
  currentSearch = e.target.value;
  applyFilters();
});

function addToCart(id) {
  const product = products.find((p) => p.id === id);
  if (!product) return;
  const existing = cart.find((item) => item.id === id);

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...product, qty: 1 });
  }
  updateCartUI();
}

function removeFromCart(id) {
  cart = cart.filter((item) => item.id !== id);
  updateCartUI();
}

function updateCartUI() {
  const countEl = document.getElementById("cart-count");
  const totalEl = document.getElementById("cart-total");
  const itemsEl = document.getElementById("cart-items");

  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  if (countEl) countEl.textContent = totalQty;
  if (totalEl) totalEl.textContent = totalPrice;

  if (!itemsEl) return;

  if (cart.length === 0) {
    itemsEl.innerHTML = "<p>السلة فارغة حالياً.</p>";
    return;
  }

  itemsEl.innerHTML = cart.map((item) => `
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
  document.getElementById("cart-modal")?.classList.toggle("hidden");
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
  cart.forEach((item) => {
    const subtotal = item.price * item.qty;
    total += subtotal;
    message += `- ${item.name} (${item.qty}) = ${subtotal} درهم\n`;
  });

  message += `\nالمجموع الكلي: ${total} درهم`;

  window.location.href = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

applyFilters();
updateCartUI();
