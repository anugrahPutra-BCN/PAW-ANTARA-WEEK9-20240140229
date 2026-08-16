const API = "/api";

const authScreen = document.getElementById("authScreen");
const appScreen = document.getElementById("appScreen");
const authForm = document.getElementById("authForm");
const authUsername = document.getElementById("authUsername");
const authPassword = document.getElementById("authPassword");
const authError = document.getElementById("authError");
const registerBtn = document.getElementById("registerBtn");
const meUsername = document.getElementById("meUsername");
const logoutBtn = document.getElementById("logoutBtn");

const todoForm = document.getElementById("todoForm");
const fTitle = document.getElementById("fTitle");
const fDescription = document.getElementById("fDescription");
const fPriority = document.getElementById("fPriority");
const fCategory = document.getElementById("fCategory");
const fDueDate = document.getElementById("fDueDate");

const filterSearch = document.getElementById("filterSearch");
const filterStatus = document.getElementById("filterStatus");
const filterPriority = document.getElementById("filterPriority");

const statusMsg = document.getElementById("statusMsg");
const todoList = document.getElementById("todoList");

// ---------- Helper: panggil API, selalu kirim cookie session ----------
async function api(path, options = {}) {
  const res = await fetch(API + path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    credentials: "include",
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Terjadi kesalahan");
  }
  return json;
}

// ---------- Auth ----------
async function checkSession() {
  try {
    const { data } = await api("/auth/me");
    meUsername.textContent = data.username;
    showApp();
    loadTodos();
  } catch {
    showAuth();
  }
}

function showAuth() {
  authScreen.classList.remove("hidden");
  appScreen.classList.add("hidden");
}

function showApp() {
  authScreen.classList.add("hidden");
  appScreen.classList.remove("hidden");
}

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authError.classList.add("hidden");
  try {
    const { data } = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username: authUsername.value, password: authPassword.value }),
    });
    meUsername.textContent = data.username;
    showApp();
    loadTodos();
  } catch (err) {
    authError.textContent = err.message;
    authError.classList.remove("hidden");
  }
});

registerBtn.addEventListener("click", async () => {
  authError.classList.add("hidden");
  try {
    await api("/auth/register", {
      method: "POST",
      body: JSON.stringify({ username: authUsername.value, password: authPassword.value }),
    });
    // langsung login setelah register
    const { data } = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username: authUsername.value, password: authPassword.value }),
    });
    meUsername.textContent = data.username;
    showApp();
    loadTodos();
  } catch (err) {
    authError.textContent = err.message;
    authError.classList.remove("hidden");
  }
});

logoutBtn.addEventListener("click", async () => {
  await api("/auth/logout", { method: "POST" });
  showAuth();
});

// ---------- Todo CRUD ----------
function buildQuery() {
  const params = new URLSearchParams();
  if (filterSearch.value.trim()) params.set("search", filterSearch.value.trim());
  if (filterStatus.value) params.set("status", filterStatus.value);
  if (filterPriority.value) params.set("priority", filterPriority.value);
  return params.toString() ? `?${params.toString()}` : "";
}

async function loadTodos() {
  statusMsg.textContent = "Memuat todo...";
  try {
    const { data } = await api("/todos" + buildQuery());
    renderTodos(data);
    statusMsg.textContent = `${data.length} todo ditemukan`;
  } catch (err) {
    statusMsg.textContent = "Gagal memuat todo: " + err.message;
  }
}

function renderTodos(todos) {
  todoList.innerHTML = "";

  if (!todos.length) {
    todoList.innerHTML = `<p class="text-sm text-slate-400 italic">Belum ada todo. Tambahkan yang pertama di atas.</p>`;
    return;
  }

  todos.forEach((todo) => {
    const card = document.createElement("div");
    card.className = "bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-start gap-3";

    card.innerHTML = `
      <input type="checkbox" ${todo.is_done ? "checked" : ""}
        class="mt-1 h-4 w-4 rounded border-slate-300 accent-amber-500 todo-toggle" data-id="${todo.id}" />
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <h3 class="font-semibold text-slate-900 ${todo.is_done ? "line-through text-slate-400" : ""}">${escapeHtml(todo.title)}</h3>
          <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full prio-${todo.priority}">${todo.priority}</span>
          <span class="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">${escapeHtml(todo.category)}</span>
          ${todo.due_date ? `<span class="text-[11px] text-slate-400">Tenggat: ${todo.due_date}</span>` : ""}
        </div>
        ${todo.description ? `<p class="text-sm text-slate-500 mt-1">${escapeHtml(todo.description)}</p>` : ""}
      </div>
      <button class="text-xs text-rose-500 hover:text-rose-700 todo-delete" data-id="${todo.id}">Hapus</button>
    `;

    todoList.appendChild(card);
  });

  document.querySelectorAll(".todo-toggle").forEach((el) => {
    el.addEventListener("change", async (e) => {
      const id = e.target.dataset.id;
      try {
        await api(`/todos/${id}`, {
          method: "PUT",
          body: JSON.stringify({ is_done: e.target.checked }),
        });
        loadTodos();
      } catch (err) {
        alert(err.message);
      }
    });
  });

  document.querySelectorAll(".todo-delete").forEach((el) => {
    el.addEventListener("click", async (e) => {
      const id = e.target.dataset.id;
      if (!confirm("Hapus todo ini?")) return;
      try {
        await api(`/todos/${id}`, { method: "DELETE" });
        loadTodos();
      } catch (err) {
        alert(err.message);
      }
    });
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

todoForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await api("/todos", {
      method: "POST",
      body: JSON.stringify({
        title: fTitle.value,
        description: fDescription.value || undefined,
        priority: fPriority.value,
        category: fCategory.value || undefined,
        due_date: fDueDate.value || undefined,
      }),
    });
    todoForm.reset();
    fPriority.value = "medium";
    loadTodos();
  } catch (err) {
    alert(err.message);
  }
});

[filterSearch, filterStatus, filterPriority].forEach((el) => {
  el.addEventListener("input", loadTodos);
  el.addEventListener("change", loadTodos);
});

// ---------- Mulai ----------
checkSession();
