const express = require('express');
const cors = require('cors');
const { nanoid } = require('nanoid');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory database
// Format: { id: { originalUrl, scanCount, createdAt } }
const urlDatabase = {};

// 1. Generate QR Code ID
app.post('/api/shorten', (req, res) => {
    const { url } = req.body;
    
    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    try {
        // Basic URL validation
        new URL(url);
    } catch (e) {
        return res.status(400).json({ error: 'Invalid URL format' });
    }

    const id = nanoid(6); // Generate a 6-character short id
    
    urlDatabase[id] = {
        originalUrl: url,
        scanCount: 0,
        createdAt: new Date().toISOString()
    };

    const shortUrl = `${req.protocol}://${req.get('host')}/r/${id}`;
    
    res.json({ id, shortUrl, originalUrl: url });
});

// 2. Redirect Route & Increment Counter
app.get('/r/:id', (req, res) => {
    const { id } = req.params;
    
    const record = urlDatabase[id];
    
    if (!record) {
        return res.status(404).send('URL not found');
    }

    // Increment scan counter
    record.scanCount += 1;
    
    // Redirect to original URL
    res.redirect(record.originalUrl);
});

// 3. Stats Route
app.get('/api/stats/:id', (req, res) => {
    const { id } = req.params;
    
    const record = urlDatabase[id];
    
    if (!record) {
        return res.status(404).json({ error: 'URL not found' });
    }

    res.json({
        id,
        scanCount: record.scanCount,
        originalUrl: record.originalUrl
    });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
