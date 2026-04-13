const bcrypt = require('bcrypt');

async function generarHash() {
  const password = 'Alex123*'; // ← cambia si quieres

  const hash = await bcrypt.hash(password, 10);

  console.log('Password:', password);
  console.log('Hash:', hash);
}

generarHash();