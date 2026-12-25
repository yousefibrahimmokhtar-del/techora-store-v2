/* =========================================================
   TECHORA — main.js  (one small file shared by all pages)

   1. Settings
   2. Cart helpers (localStorage)
   3. Header: menu + cart badge
   4. "Add to cart" buttons on product cards
   5. Product links (send card data to product.html)
   6. Scroll reveal animation
   7. Products page: search / filter / sort
   8. Product page: fill data from the URL
   9. Checkout page: cart list + WhatsApp order
   ========================================================= */

/* ---------- 1. Settings ---------- */
// Your WhatsApp number: country code + number, digits only (no + or spaces)
const WHATSAPP_NUMBER = "201000000000";
const CART_KEY = "techora_cart";
const SHIPPING_FEE = 7;
const FREE_SHIPPING_FROM = 100;

/* Small shortcuts so the code is shorter to read */
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const money = (n) => "$" + n.toFixed(2);

/* ---------- 2. Cart helpers ---------- */
function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch (error) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateBadge();
}

// item = { id, name, price, image, category }
function addToCart(item, qty = 1) {
  const cart = getCart();
  const found = cart.find((p) => p.id === item.id);

  if (found) {
    found.qty += qty; // already in cart -> just increase quantity
  } else {
    cart.push({ ...item, qty: qty });
  }

  saveCart(cart);
  showToast(`<b>${item.name}</b> added to cart · <a href="checkout.html">View cart</a>`);
}

function updateBadge() {
  const total = getCart().reduce((sum, p) => sum + p.qty, 0);
  const badge = $("#cartBadge");
  if (!badge) return;
  badge.textContent = total;
  badge.hidden = total === 0;
  badge.classList.remove("bump");
  void badge.offsetWidth; // restart the animation
  badge.classList.add("bump");
}

function showToast(html) {
  const old = $(".toast");
  if (old) old.remove();

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = html;
  document.body.appendChild(toast);

  setTimeout(() => toast.classList.add("out"), 2800);
  setTimeout(() => toast.remove(), 3200);
}

/* ---------- 3. Header ---------- */
updateBadge();

const menuBtn = $("#menuBtn");
if (menuBtn) {
  menuBtn.addEventListener("click", () => $("#nav").classList.toggle("open"));
}

/* ---------- 4. "Add to cart" on product cards ---------- */
// We read the data ONLY from the card that was clicked (its data-* attributes)
document.addEventListener("click", (event) => {
  const button = event.target.closest(".product-card .js-add");
  if (!button) return;

  const card = button.closest(".product-card");
  addToCart({
    id: card.dataset.id,
    name: card.dataset.name,
    price: Number(card.dataset.price),
    image: card.dataset.image,
    category: card.dataset.category,
  });

  // small feedback on the button
  const oldText = button.textContent;
  button.textContent = "Added ✓";
  button.classList.add("added");
  setTimeout(() => {
    button.textContent = oldText;
    button.classList.remove("added");
  }, 1200);
});

/* ---------- 5. Product links ---------- */
// product.html has no database, so we pass the card data in the URL
$$(".product-card").forEach((card) => {
  const params = new URLSearchParams({ ...card.dataset }); // turns all data-* into ?id=..&name=..
  card.querySelectorAll(".js-product-link").forEach((link) => {
    link.href = "product.html?" + params.toString();
  });
});

/* ---------- 6. Scroll reveal ---------- */
const revealItems = $$(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  revealItems.forEach((el, i) => {
    el.style.transitionDelay = (i % 4) * 80 + "ms"; // small stagger
    observer.observe(el);
  });
} else {
  revealItems.forEach((el) => el.classList.add("visible"));
}

/* ---------- 7. Products page: search / filter / sort ---------- */
const grid = $("#productGrid");
if (grid) {
  const cards = $$("#productGrid .product-card");
  const searchInput = $("#search");
  const priceInput = $("#priceRange");
  const sortSelect = $("#sort");
  const catButtons = $$(".cat-btn");
  let activeCategory = "all";

  cards.forEach((card, i) => (card.dataset.index = i)); // remember original order

  // category counters
  catButtons.forEach((btn) => {
    const cat = btn.dataset.category;
    const count = cat === "all" ? cards.length : cards.filter((c) => c.dataset.category === cat).length;
    btn.querySelector("span").textContent = count;
  });

  function applyFilters() {
    const text = searchInput.value.trim().toLowerCase();
    const maxPrice = Number(priceInput.value);
    let shown = 0;

    cards.forEach((card) => {
      const matchCategory = activeCategory === "all" || card.dataset.category === activeCategory;
      const matchText = card.dataset.name.toLowerCase().includes(text);
      const matchPrice = Number(card.dataset.price) <= maxPrice;
      const visible = matchCategory && matchText && matchPrice;

      card.hidden = !visible;
      if (visible) shown++;
    });

    $("#priceValue").textContent = "$" + maxPrice;
    $("#resultCount").textContent = `Showing ${shown} product${shown === 1 ? "" : "s"}`;
    $("#emptyState").hidden = shown !== 0;
  }

  function applySort() {
    const by = sortSelect.value;
    const sorted = [...cards].sort((a, b) => {
      if (by === "low") return a.dataset.price - b.dataset.price;
      if (by === "high") return b.dataset.price - a.dataset.price;
      if (by === "rating") return b.dataset.rating - a.dataset.rating;
      return a.dataset.index - b.dataset.index; // featured = original order
    });
    sorted.forEach((card) => grid.appendChild(card)); // re-append in the new order
  }

  function setCategory(cat) {
    activeCategory = cat;
    catButtons.forEach((b) => b.classList.toggle("active", b.dataset.category === cat));
    applyFilters();
  }

  catButtons.forEach((btn) => btn.addEventListener("click", () => setCategory(btn.dataset.category)));
  searchInput.addEventListener("input", applyFilters);
  priceInput.addEventListener("input", applyFilters);
  sortSelect.addEventListener("change", applySort);
  $("#resetFilters").addEventListener("click", () => {
    searchInput.value = "";
    priceInput.value = priceInput.max;
    setCategory("all");
  });

  // open with a category from the URL, e.g. products.html?category=watches
  const urlParams = new URLSearchParams(location.search);
  setCategory(urlParams.get("category") || "all");
}

/* ---------- 8. Product page ---------- */
const product = $("#product");
if (product) {
  const p = new URLSearchParams(location.search);

  // if the URL has product data, replace the default content
  if (p.get("name")) {
    product.dataset.id = p.get("id");
    product.dataset.name = p.get("name");
    product.dataset.price = p.get("price");
    product.dataset.image = p.get("image");
    product.dataset.category = p.get("category");

    $("#pName").textContent = p.get("name");
    $("#pCrumb").textContent = p.get("name");
    $("#pPrice").textContent = money(Number(p.get("price")));
    $("#pImage").src = p.get("image");
    $("#pImage").alt = p.get("name");
    $("#pDesc").textContent = p.get("desc");
    $("#pRating").textContent = p.get("rating");
    $("#pReviews").textContent = p.get("reviews");
    $("#pCategory").textContent = p.get("categoryLabel");
    document.title = p.get("name") + " — Techora";
  }

  // quantity buttons
  let qty = 1;
  $("#qtyPlus").addEventListener("click", () => ($("#qtyValue").textContent = ++qty));
  $("#qtyMinus").addEventListener("click", () => {
    if (qty > 1) $("#qtyValue").textContent = --qty;
  });

  const currentItem = () => ({
    id: product.dataset.id,
    name: product.dataset.name,
    price: Number(product.dataset.price),
    image: product.dataset.image,
    category: product.dataset.category,
  });

  $("#addBtn").addEventListener("click", () => addToCart(currentItem(), qty));
  $("#buyBtn").addEventListener("click", () => {
    addToCart(currentItem(), qty);
    location.href = "checkout.html";
  });

  // related products: same category first, never the current product, max 4
  const relatedGrid = $("#relatedGrid");
  const related = $$("#relatedGrid .product-card")
    .filter((c) => c.dataset.id !== product.dataset.id)
    .sort((a, b) => (b.dataset.category === product.dataset.category) - (a.dataset.category === product.dataset.category));
  $$("#relatedGrid .product-card").forEach((c) => (c.hidden = true));
  related.slice(0, 4).forEach((c) => {
    c.hidden = false;
    relatedGrid.appendChild(c);
  });
}

/* ---------- 9. Checkout page ---------- */
const cartList = $("#cartList");
if (cartList) {
  function renderCart() {
    const cart = getCart();

    if (cart.length === 0) {
      cartList.innerHTML = `
        <div class="cart-empty">
          <h3>Your cart is empty</h3>
          <p>Looks like you haven't added anything yet.</p>
          <a href="products.html" class="btn btn-dark">Browse products</a>
        </div>`;
    } else {
      cartList.innerHTML = cart
        .map(
          (item) => `
        <div class="cart-item">
          <img src="${item.image}" alt="${item.name}">
          <div>
            <h4>${item.name}</h4>
            <small>${money(item.price)} each</small>
            <div class="qty">
              <button type="button" data-action="dec" data-id="${item.id}" aria-label="Decrease">−</button>
              <span>${item.qty}</span>
              <button type="button" data-action="inc" data-id="${item.id}" aria-label="Increase">+</button>
            </div>
          </div>
          <div class="cart-item-end">
            <strong>${money(item.price * item.qty)}</strong>
            <button type="button" class="remove" data-action="remove" data-id="${item.id}">Remove</button>
          </div>
        </div>`
        )
        .join("");
    }

    // totals
    const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
    $("#subtotal").textContent = money(subtotal);
    $("#shipping").textContent = shipping === 0 ? "Free" : money(shipping);
    $("#total").textContent = money(subtotal + shipping);
    $("#placeOrder").disabled = cart.length === 0;

    // free shipping progress bar
    const left = FREE_SHIPPING_FROM - subtotal;
    $("#progressBar").style.width = Math.min(100, (subtotal / FREE_SHIPPING_FROM) * 100) + "%";
    $("#shipNote").innerHTML =
      subtotal === 0 ? `Free shipping on orders over <b>${money(FREE_SHIPPING_FROM)}</b>`
        : left > 0 ? `Add <b>${money(left)}</b> more for free shipping`
          : `🎉 You got <b>free shipping</b>!`;
  }

  // + / − / remove buttons (one listener for all items)
  cartList.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-action]");
    if (!btn) return;

    let cart = getCart();
    const item = cart.find((i) => i.id === btn.dataset.id);

    if (btn.dataset.action === "inc") item.qty++;
    if (btn.dataset.action === "dec") item.qty = Math.max(1, item.qty - 1);
    if (btn.dataset.action === "remove") cart = cart.filter((i) => i.id !== item.id);

    saveCart(cart);
    renderCart();
  });

  // build the WhatsApp message
  $("#orderForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const cart = getCart();
    if (cart.length === 0) return;

    const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    const shipping = subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;

    const lines = cart.map((i, n) => `${n + 1}. ${i.name} x${i.qty} = ${money(i.price * i.qty)}`);
    const message = [
      "🛒 *New Order — Techora*",
      "",
      "*Customer*",
      "Name: " + $("#fName").value,
      "Phone: " + $("#fPhone").value,
      "City: " + $("#fCity").value,
      "Address: " + $("#fAddress").value,
      "",
      "*Items*",
      ...lines,
      "",
      "Subtotal: " + money(subtotal),
      "Shipping: " + (shipping === 0 ? "Free" : money(shipping)),
      "*Total: " + money(subtotal + shipping) + "*",
      $("#fNotes").value ? "\nNotes: " + $("#fNotes").value : "",
    ].join("\n");

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");

    // show success window and clear the cart
    $("#waAgain").href = url;
    $("#successModal").hidden = false;
    saveCart([]);
    renderCart();
  });

  renderCart();
}

/* ---------- Newsletter (demo only) ---------- */
const newsForm = $("#newsForm");
if (newsForm) {
  newsForm.addEventListener("submit", (event) => {
    event.preventDefault();
    newsForm.reset();
    showToast("Thanks for subscribing! 🎉");
  });
}
