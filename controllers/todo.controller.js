const { Op } = require("sequelize");
const { Todo } = require("../models");
const sendResponse = require("../utils/response");

const ALLOWED_PRIORITY = ["low", "medium", "high"];
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateString(value) {
  if (!DATE_REGEX.test(value)) return false;
  const parsed = new Date(value);
  return !Number.isNaN(parsed.getTime());
}

// GET /todos -> ambil semua todo milik user yg login
// Mendukung query filter opsional:
//   ?search=kata_kunci      -> cari di title
//   ?status=done|pending    -> filter berdasarkan is_done
//   ?priority=low|medium|high
//   ?category=nama_kategori
async function getTodos(req, res) {
  try {
    const { search, status, priority, category } = req.query;

    const where = { user_id: req.session.userId };

    if (search && search.trim() !== "") {
      where.title = { [Op.iLike]: `%${search.trim()}%` };
    }

    if (status === "done") {
      where.is_done = true;
    } else if (status === "pending") {
      where.is_done = false;
    }

    if (priority && ALLOWED_PRIORITY.includes(priority)) {
      where.priority = priority;
    }

    if (category && category.trim() !== "") {
      where.category = category.trim();
    }

    const todos = await Todo.findAll({
      where,
      order: [["createdAt", "DESC"]],
    });

    return sendResponse(res, { message: "Berhasil ambil todo", data: todos });
  } catch (err) {
    return sendResponse(res, {
      code: 500,
      success: false,
      message: err.message,
    });
  }
}

// GET /todos/:id -> ambil detail satu todo milik user yg login
async function getTodoById(req, res) {
  try {
    const { id } = req.params;

    const todo = await Todo.findOne({
      where: { id, user_id: req.session.userId },
    });

    if (!todo) {
      return sendResponse(res, {
        code: 404,
        success: false,
        message: "Todo tidak ditemukan",
      });
    }

    return sendResponse(res, { message: "Berhasil ambil detail todo", data: todo });
  } catch (err) {
    return sendResponse(res, {
      code: 500,
      success: false,
      message: err.message,
    });
  }
}

// POST /todos -> tambah todo baru
async function addTodo(req, res) {
  try {
    const { title, description, priority, category, due_date } = req.body;

    if (!title || typeof title !== "string" || !title.trim()) {
      return sendResponse(res, {
        code: 400,
        success: false,
        message: "title wajib diisi",
      });
    }

    if (priority && !ALLOWED_PRIORITY.includes(priority)) {
      return sendResponse(res, {
        code: 400,
        success: false,
        message: `priority harus salah satu dari: ${ALLOWED_PRIORITY.join(", ")}`,
      });
    }

    if (category !== undefined && category !== null && typeof category !== "string") {
      return sendResponse(res, {
        code: 400,
        success: false,
        message: "category harus berupa teks",
      });
    }

    if (due_date !== undefined && due_date !== null && due_date !== "" && !isValidDateString(due_date)) {
      return sendResponse(res, {
        code: 400,
        success: false,
        message: "due_date harus berformat YYYY-MM-DD, mis. 2026-08-20",
      });
    }

    const todo = await Todo.create({
      title: title.trim(),
      description: description || null,
      priority: priority || "medium",
      category: category && category.trim() !== "" ? category.trim() : "umum",
      due_date: due_date || null,
      user_id: req.session.userId,
    });

    return sendResponse(res, {
      code: 201,
      message: "Todo berhasil ditambahkan",
      data: todo,
    });
  } catch (err) {
    if (err.name === "SequelizeValidationError") {
      return sendResponse(res, {
        code: 400,
        success: false,
        message: err.errors.map((e) => e.message).join(", "),
      });
    }
    return sendResponse(res, {
      code: 500,
      success: false,
      message: err.message,
    });
  }
}

// PUT /todos/:id -> update todo (title / description / is_done / priority / category / due_date)
async function updateTodo(req, res) {
  try {
    const { id } = req.params;
    const { title, description, is_done, priority, category, due_date } = req.body;

    const todo = await Todo.findOne({
      where: { id, user_id: req.session.userId },
    });
    if (!todo) {
      return sendResponse(res, {
        code: 404,
        success: false,
        message: "Todo tidak ditemukan",
      });
    }

    if (priority !== undefined && !ALLOWED_PRIORITY.includes(priority)) {
      return sendResponse(res, {
        code: 400,
        success: false,
        message: `priority harus salah satu dari: ${ALLOWED_PRIORITY.join(", ")}`,
      });
    }

    if (category !== undefined && category !== null && typeof category !== "string") {
      return sendResponse(res, {
        code: 400,
        success: false,
        message: "category harus berupa teks",
      });
    }

    if (due_date !== undefined && due_date !== null && due_date !== "" && !isValidDateString(due_date)) {
      return sendResponse(res, {
        code: 400,
        success: false,
        message: "due_date harus berformat YYYY-MM-DD, mis. 2026-08-20",
      });
    }

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return sendResponse(res, {
          code: 400,
          success: false,
          message: "title tidak boleh kosong",
        });
      }
      todo.title = title.trim();
    }
    if (description !== undefined) todo.description = description;
    if (is_done !== undefined) todo.is_done = Boolean(is_done);
    if (priority !== undefined) todo.priority = priority;
    if (category !== undefined) todo.category = category.trim() || "umum";
    if (due_date !== undefined) todo.due_date = due_date;

    await todo.save();

    return sendResponse(res, { message: "Todo berhasil diupdate", data: todo });
  } catch (err) {
    if (err.name === "SequelizeValidationError") {
      return sendResponse(res, {
        code: 400,
        success: false,
        message: err.errors.map((e) => e.message).join(", "),
      });
    }
    return sendResponse(res, {
      code: 500,
      success: false,
      message: err.message,
    });
  }
}

// DELETE /todos/:id
async function deleteTodo(req, res) {
  try {
    const { id } = req.params;

    const todo = await Todo.findOne({
      where: { id, user_id: req.session.userId },
    });
    if (!todo) {
      return sendResponse(res, {
        code: 404,
        success: false,
        message: "Todo tidak ditemukan",
      });
    }

    await todo.destroy();

    return sendResponse(res, { message: "Todo berhasil dihapus" });
  } catch (err) {
    return sendResponse(res, {
      code: 500,
      success: false,
      message: err.message,
    });
  }
}

module.exports = { getTodos, getTodoById, addTodo, updateTodo, deleteTodo };
