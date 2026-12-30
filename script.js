">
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
