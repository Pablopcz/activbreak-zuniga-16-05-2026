const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// 1. Conexión a tu MySQL (activbreak_db)
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '', 
  database: 'activbreak_db' 
});

db.connect((err) => {
  if (err) {
    console.error('❌ Error al conectar MySQL:', err);
    return;
  }
  console.log('✅ Servidor conectado a MySQL exitosamente');
});

// --- RUTAS GET ---

// Obtener todas las pausas disponibles
app.get('/pausas', (req, res) => {
  db.query('SELECT * FROM pausas', (err, results) => {
    if (err) return res.status(500).send(err);
    res.json(results);
  });
});

/**
 * Obtener logros de un usuario específico
 */
app.get('/logros/:usuario_id', (req, res) => {
  const { usuario_id } = req.params;
  const query = 'SELECT nombre_logro, fecha_logro FROM logros_usuarios WHERE usuario_id = ? ORDER BY fecha_logro DESC';
  
  db.query(query, [usuario_id], (err, results) => {
    if (err) return res.status(500).send(err);
    res.json(results);
  });
});

// --- RUTAS POST ---

// Login de usuario (Soporta login social y tradicional)
app.post('/login', (req, res) => {
  const { email, password, isSocialLogin } = req.body;

  let query = 'SELECT * FROM usuarios WHERE email = ?';
  let params = [email];

  if (!isSocialLogin) {
    query += ' AND password = ?';
    params.push(password);
  }

  db.query(query, params, (err, results) => {
    if (err) return res.status(500).send(err);
    
    if (results.length > 0) {
      res.json({ success: true, usuario: results[0] });
    } else {
      res.status(401).json({ 
        success: false, 
        message: isSocialLogin ? 'Correo de Gmail no registrado' : 'Usuario o clave incorrectos' 
      });
    }
  });
});

/**
 * Guardar logros (Validado para evitar errores de datos nulos)
 */
app.post('/logros', (req, res) => {
  const { usuario_id, nombre_logro } = req.body;

  if (!usuario_id || !nombre_logro) {
    return res.status(400).json({ success: false, mensaje: 'Faltan datos (usuario_id o nombre)' });
  }

  const query = 'INSERT INTO logros_usuarios (usuario_id, nombre_logro) VALUES (?, ?)';
  
  db.query(query, [usuario_id, nombre_logro], (err, result) => {
    if (err) {
      console.error("❌ Error en INSERT logros:", err);
      return res.status(500).send(err);
    }
    res.json({ success: true, id: result.insertId, mensaje: 'Logro guardado con éxito' });
  });
});

/**
 * 🚀 NUEVA RUTA: Agendar rutinas pendientes
 * Recibe los datos desde cumplimiento.component.ts
 */
app.post('/api/agendar', (req, res) => {
  const { nombre_rutina, fecha, hora } = req.body;

  // Validación de campos obligatorios capturados en el HTML
  if (!nombre_rutina || !fecha || !hora) {
    return res.status(400).json({ success: false, message: 'Faltan datos obligatorios (Rutina, Fecha u Hora)' });
  }

  // Ajustado para usar 'usuario_pablo' como aparece en tu tabla de phpMyAdmin
  const query = 'INSERT INTO agendamientos (nombre_rutina, fecha, hora, usuario_pablo) VALUES (?, ?, ?, ?)';
  
  const nombreFijo = 'Pablo Cesar Zuñiga'; 

  db.query(query, [nombre_rutina, fecha, hora, nombreFijo], (err, result) => {
    if (err) {
      console.error("❌ Error al insertar agendamiento:", err);
      return res.status(500).json({ success: false, error: err });
    }
    res.json({ 
      success: true, 
      mensaje: 'Rutina agendada correctamente en MySQL',
      id: result.insertId 
    });
  });
});

app.listen(3000, () => {
  console.log('🚀 Servidor backend ActivBreak corriendo en puerto 3000');
});