const bcrypt = require("bcrypt");
const db = require("./database");

(async () => {
    const [users] = await db.query("SELECT id, password FROM users");

    for (const u of users) {
        if (u.password.startsWith("$2")) continue; // já tem hash

        const hash = await bcrypt.hash(u.password, 10);
        await db.execute(
            "UPDATE users SET password = ? WHERE id = ?",
            [hash, u.id]
        );
    }

    console.log("Passwords atualizadas.");
    process.exit();
})();