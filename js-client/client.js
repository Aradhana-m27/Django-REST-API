const baseEndpoint = "http://localhost:8000/api";

// Algolia: use your Application ID and your SEARCH-ONLY key.
// Never put the Write API key in this file, because anyone can read it in the browser.
const ALGOLIA_APP_ID = "20MAFDNDU2";
const ALGOLIA_SEARCH_KEY = "05b4383f0a082a60b7b23e4c6b83dfd8";
const ALGOLIA_INDEX = "ara_Product";
const loginForm = document.getElementById("login-form");
const loginPanel = document.getElementById("login-panel");
const logoutBtn = document.getElementById("logout-btn");
const userArea = document.getElementById("user-area");
const userChip = document.getElementById("user-chip");
const toast = document.getElementById("toast");
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");

// Declared up here so the startup code below can use them safely.
let toastTimer;
let latestRequest = 0;
const message = document.getElementById("message");
const list = document.getElementById("product-list");

loginForm.addEventListener("submit", handleLogin);
logoutBtn.addEventListener("click", handleLogout);

let searchTimer;
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  clearTimeout(searchTimer);
  fetchProducts(searchInput.value.trim());
});
// Search while typing, after a short pause so we don't call the API on every key.
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => fetchProducts(searchInput.value.trim()), 350);
});

// If a token is already saved, skip the login screen.
if (localStorage.getItem("access_token")) {
  showLoggedIn(localStorage.getItem("username"));
  fetchProducts();
}

function setMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError && text !== "");
}

function showLoggedIn(username) {
  loginPanel.hidden = true;
  userArea.hidden = false;
  searchForm.hidden = false;

  const name = username || "you";
  const avatar = document.createElement("span");
  avatar.className = "avatar";
  avatar.textContent = name.charAt(0).toUpperCase();
  const label = document.createElement("span");
  label.textContent = `Logged in as ${name}`;
  userChip.replaceChildren(avatar, label);
}

function showLoggedOut() {
  loginPanel.hidden = false;
  userArea.hidden = true;
  searchForm.hidden = true;
  searchInput.value = "";
  localStorage.removeItem("username");
  list.replaceChildren();
}

function showToast(text) {
  toast.textContent = text;
  toast.hidden = false;
  toast.classList.remove("show");
  void toast.offsetWidth; // restart the animation if it's already showing
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
    toast.hidden = true;
  }, 3200);
}

function handleLogin(event) {
  event.preventDefault();
  const credentials = Object.fromEntries(new FormData(loginForm));
  setMessage("Logging in...");

  fetch(`${baseEndpoint}/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  })
    .then((response) => response.json())
    .then((data) => {
      if (data.access) {
        localStorage.setItem("access_token", data.access);
        localStorage.setItem("refresh_token", data.refresh);
        localStorage.setItem("username", credentials.username);
        loginForm.reset();
        setMessage("");
        showLoggedIn(credentials.username);
        showToast(`✨ Logged in successfully! Hi, ${credentials.username}`);
        fetchProducts();
      } else {
        setMessage("Wrong username or password. Check both and try again.", true);
      }
    })
    .catch((error) => {
      setMessage("Can't reach the API. Check that Django is running on port 8000.", true);
      console.error(error);
    });
}

function handleLogout() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  setMessage("You're logged out.");
  showLoggedOut();
}

function fetchProducts(query = "") {
  const token = localStorage.getItem("access_token");
  const requestId = ++latestRequest;
  setMessage(query ? "Searching..." : "Loading products...");

  // Searches go to Algolia; an empty search shows the normal list from Django.
  if (query) {
    searchAlgolia(query, requestId);
    return;
  }

  const url = `${baseEndpoint}/products/`;

  fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  })
    .then((response) => {
      if (response.status === 401) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        showLoggedOut();
        setMessage("Your session expired. Log in again.", true);
        return null;
      }
      if (response.status === 403) {
        setMessage("This account isn't allowed to view products.", true);
        return null;
      }
      if (!response.ok) {
        throw new Error(`The API answered with status ${response.status}`);
      }
      return response.json();
    })
    .then((data) => {
      if (data && requestId === latestRequest) {
        setMessage("");
        renderProducts(data.results, query);
      }
    })
    .catch((error) => {
      if (error instanceof TypeError && /fetch|load failed|network/i.test(error.message)) {
        setMessage("Can't reach the API. Check that Django is running on port 8000.", true);
      } else {
        setMessage(`Couldn't load products: ${error.message}. See the console for details.`, true);
      }
      console.error(error);
    });
}

function searchAlgolia(query, requestId) {
  if (ALGOLIA_SEARCH_KEY.startsWith("PASTE_")) {
    setMessage("Paste your Algolia Search API key at the top of client.js first.", true);
    return;
  }

  fetch(`https://${ALGOLIA_APP_ID}-dsn.algolia.net/1/indexes/${ALGOLIA_INDEX}/query`, {
    method: "POST",
    headers: {
      "X-Algolia-Application-Id": ALGOLIA_APP_ID,
      "X-Algolia-API-Key": ALGOLIA_SEARCH_KEY,
      // text/plain avoids an extra browser preflight request; the body is still JSON.
      "Content-Type": "text/plain",
    },
    body: JSON.stringify({ query, hitsPerPage: 20 }),
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Algolia answered with status ${response.status}`);
      }
      return response.json();
    })
    .then((data) => {
      if (requestId !== latestRequest) return; // a newer search is already running
      setMessage("");
      // Reshape Algolia hits to look like the products from the Django API.
      const products = data.hits.map((hit) => ({
        title: hit.title,
        content: hit.content,
        price: Number(hit.price).toFixed(2),
        sale_price: hit.sale_price,
        owner: hit.user_username ? { username: hit.user_username } : null,
      }));
      renderProducts(products, query);
    })
    .catch((error) => {
      setMessage(`Search failed: ${error.message}. See the console for details.`, true);
      console.error(error);
    });
}

function renderProducts(products, query = "") {
  list.replaceChildren();

  if (!products.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = query
      ? `No products match "${query}". Try a different word.`
      : "No products yet. Add one in the API and reload.";
    list.appendChild(empty);
    return;
  }

  products.forEach((product, index) => {
    const card = document.createElement("article");
    card.className = `card tint-${index % 5}`;
    card.style.animationDelay = `${index * 60}ms`;

    const band = document.createElement("div");
    band.className = `card-band band-${index % 5}`;
    band.textContent = product.title;

    const body = document.createElement("div");
    body.className = "card-body";

    if (product.content) {
      const text = document.createElement("p");
      text.textContent = product.content;
      body.appendChild(text);
    }

    if (product.owner) {
      const owner = document.createElement("span");
      owner.className = "owner";
      owner.textContent = `Owner: ${product.owner.username}`;
      body.appendChild(owner);
    }

    const prices = document.createElement("div");
    prices.className = "prices";

    const sale = document.createElement("span");
    sale.className = "sale";
    sale.textContent = `$${product.sale_price}`;

    const was = document.createElement("span");
    was.className = "was";
    was.textContent = `$${product.price}`;

    prices.append(sale, was);
    body.appendChild(prices);

    card.append(band, body);
    list.appendChild(card);
  });
}