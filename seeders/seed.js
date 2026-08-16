require("dotenv").config();
const bcrypt = require("bcrypt");
const { sequelize, User, Todo } = require("../models");

const SALT_ROUNDS = 10;

async function seed() {
  try {
    await sequelize.authenticate();
    console.log("Koneksi database berhasil");

    // pastiin tabel udah ada
    await sequelize.sync();

    // password plain buat semua dummy user: "password123"
    const hashedPassword = await bcrypt.hash("password123", SALT_ROUNDS);

    // upsert biar aman kalo seed dijalanin berkali-kali (gak bikin duplikat)
    const [user1] = await User.findOrCreate({
      where: { username: "rizki" },
      defaults: { password: hashedPassword },
    });

    const [user2] = await User.findOrCreate({
      where: { username: "budi" },
      defaults: { password: hashedPassword },
    });

    console.log("User dummy siap:", user1.username, "&", user2.username);

    // bikin todo dummy, tapi cek dulu biar gak numpuk kalo diulang-ulang
    const existingTodos = await Todo.count({ where: { user_id: user1.id } });

    if (existingTodos === 0) {
      await Todo.bulkCreate([
        {
          title: "Belajar Sequelize",
          description: "Pelajari model, migration, dan asosiasi",
          is_done: true,
          priority: "high",
          category: "kuliah",
          due_date: "2026-08-10",
          user_id: user1.id,
        },
        {
          title: "Bikin API Todo",
          description: "Implementasi CRUD lengkap dengan ORM",
          is_done: true,
          priority: "high",
          category: "kuliah",
          due_date: "2026-08-12",
          user_id: user1.id,
        },
        {
          title: "Nambahin fitur seeder",
          is_done: false,
          priority: "medium",
          category: "kuliah",
          due_date: "2026-08-20",
          user_id: user1.id,
        },
        {
          title: "Review PR temen",
          is_done: false,
          priority: "low",
          category: "kerja",
          user_id: user2.id,
        },
        {
          title: "Fix bug login",
          description: "Session expired lebih cepat dari harusnya",
          is_done: false,
          priority: "high",
          category: "kerja",
          due_date: "2026-08-18",
          user_id: user2.id,
        },
      ]);
      console.log("Todo dummy berhasil ditambahin");
    } else {
      console.log("Todo dummy udah ada, skip supaya gak dobel");
    }

    console.log("\nSeeding selesai ✅");
    console.log("Login pake salah satu ini:");
    console.log("  username: rizki  | password: password123");
    console.log("  username: budi   | password: password123");

    process.exit(0);
  } catch (err) {
    console.error("Gagal seeding:", err.message);
    process.exit(1);
  }
}

seed();
