const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');

const app = express();
const db = new sqlite3.Database('./hearthfire.db');

app.use(cors());
app.use(bodyParser.json());

// Initialize Database Tables
db.serialize(() => {
  db.run("CREATE TABLE IF NOT EXISTS site_content (id INTEGER PRIMARY KEY, data TEXT)");
  db.run("CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, date TEXT, desc TEXT, content TEXT)");
  db.run("CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, name TEXT, video_file TEXT, short_desc TEXT, long_desc TEXT, playable INTEGER)");
});

// --- API ENDPOINTS ---

// Get all site data
app.get('/api/data', (req, res) => {
  db.get("SELECT data FROM site_content WHERE id = 1", (err, contentRow) => {
    db.all("SELECT * FROM posts ORDER BY id DESC", (err2, postRows) => {
      db.all("SELECT * FROM projects ORDER BY id ASC", (err3, projectRows) => {
        res.json({
          siteContent: contentRow ? JSON.parse(contentRow.data) : null,
          posts: postRows || [],
          projects: projectRows || []
        });
      });
    });
  });
});

// Update Site Content
app.post('/api/content', (req, res) => {
  const data = JSON.stringify(req.body);
  db.run("INSERT OR REPLACE INTO site_content (id, data) VALUES (1, ?)", [data], function(err) {
    if (err) return res.status(500).send(err);
    res.sendStatus(200);
  });
});

// Create/Update Post
app.post('/api/posts', (req, res) => {
  const { id, title, date, desc, content } = req.body;

  // If ID exists and is a database integer, update. Otherwise, insert new.
  if (id && typeof id === 'number' && id < 1000000000000) { 
    db.run(
      "UPDATE posts SET title=?, date=?, desc=?, content=? WHERE id=?", 
      [title, date, desc, content, id], 
      (err) => {
        if (err) return res.status(500).send(err);
        res.sendStatus(200);
      }
    );
  } else {
    db.run(
      "INSERT INTO posts (title, date, desc, content) VALUES (?, ?, ?, ?)", 
      [title, date, desc, content], 
      (err) => {
        if (err) return res.status(500).send(err);
        res.sendStatus(200);
      }
    );
  }
});

// Delete Post
app.delete('/api/posts/:id', (req, res) => {
  db.run("DELETE FROM posts WHERE id = ?", [req.params.id], (err) => {
    if (err) return res.status(500).send(err);
    res.sendStatus(200);
  });
});

// Create/Update Project
app.post('/api/projects', (req, res) => {
  const { id, title, name, video_file, short_desc, long_desc, playable } = req.body;
  if (id) {
    db.run(
      "UPDATE projects SET title=?, name=?, video_file=?, short_desc=?, long_desc=?, playable=? WHERE id=?",
      [title, name, video_file, short_desc, long_desc, playable ? 1 : 0, id],
      (err) => {
        if (err) return res.status(500).send(err);
        res.sendStatus(200);
      }
    );
  } else {
    db.run(
      "INSERT INTO projects (title, name, video_file, short_desc, long_desc, playable) VALUES (?, ?, ?, ?, ?, ?)",
      [title, name, video_file, short_desc, long_desc, playable ? 1 : 0],
      (err) => {
        if (err) return res.status(500).send(err);
        res.sendStatus(200);
      }
    );
  }
});

// Delete Project
app.delete('/api/projects/:id', (req, res) => {
  db.run("DELETE FROM projects WHERE id = ?", [req.params.id], (err) => {
    if (err) return res.status(500).send(err);
    res.sendStatus(200);
  });
});

// Send Contact Email
app.post('/api/send-email', async (req, res) => {
  const { subject, replyTo, message } = req.body;

  if (!subject || !replyTo || !message) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    // Configure Nodemailer with Gmail
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER || 'ataberkurlu@gmail.com',
        pass: process.env.GMAIL_PASS || 'your-app-password-here'
      }
    });

    const mailOptions = {
      from: process.env.GMAIL_USER || 'ataberkurlu@gmail.com',
      to: 'ataberkurlu@gmail.com',
      subject: `New Contact: ${subject}`,
      replyTo: replyTo,
      html: `
        <p><strong>Name:</strong> ${subject}</p>
        <p><strong>Email:</strong> ${replyTo}</p>
        <p><strong>Message:</strong></p>
        <p>${message.replace(/\n/g, '<br>')}</p>
      `
    };

    await transporter.sendMail(mailOptions);
    res.json({ success: true, message: 'Email sent successfully' });
  } catch (err) {
    console.error('Email sending error:', err);
    res.status(500).json({ error: 'Failed to send email', details: err.message });
  }
});

app.listen(5000, () => console.log('Backend running on http://localhost:5000'));