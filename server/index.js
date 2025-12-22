// =============================================
// VERSION MANAGER - Express Server with MongoDB
// =============================================

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MongoClient, ObjectId } = require('mongodb');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// MongoDB Connection
let db;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/version-manager';

async function connectDB() {
    try {
        const client = new MongoClient(MONGODB_URI);
        await client.connect();
        db = client.db();
        console.log('✅ Connected to MongoDB');
        
        // Create indexes
        await db.collection('releases').createIndex({ app_id: 1, environment: 1 });
        await db.collection('releases').createIndex({ is_breaking: 1 });
        await db.collection('releases').createIndex({ released_at: -1 });
        
        // Seed initial data if empty
        const count = await db.collection('releases').countDocuments();
        if (count === 0) {
            await seedData();
        }
    } catch (err) {
        console.error('❌ MongoDB connection error:', err.message);
        process.exit(1);
    }
    await initPasskey();
}
// Initialize default passkey
async function initPasskey() {
    const existing = await db.collection('settings').findOne({ key: 'passkey' });
    if (!existing) {
        await db.collection('settings').insertOne({
            key: 'passkey',
            value: 'admin123',
            created_at: new Date()
        });
        console.log('✅ Default passkey created: admin123');
    }
}

async function seedData() {
    const initialReleases = [
        { app_id: 'ios-parent', version: '2.3.0', build: '145', environment: 'production', notes: 'Bug fixes and performance improvements', is_breaking: false, released_at: new Date() },
        { app_id: 'ios-parent', version: '2.4.0', build: '152', environment: 'development', notes: 'New dashboard features', is_breaking: true, released_at: new Date() },
        { app_id: 'ios-partner', version: '1.8.2', build: '89', environment: 'production', notes: 'Enhanced booking flow', is_breaking: false, released_at: new Date() },
        { app_id: 'ios-partner', version: '1.9.0', build: '94', environment: 'development', notes: 'New scheduling module', is_breaking: false, released_at: new Date() },
        { app_id: 'android-parent', version: '2.3.1', build: '148', environment: 'production', notes: 'Stability improvements', is_breaking: false, released_at: new Date() },
        { app_id: 'android-parent', version: '2.4.0', build: '155', environment: 'development', notes: 'Material You theming', is_breaking: true, released_at: new Date() },
        { app_id: 'android-partner', version: '1.8.1', build: '87', environment: 'production', notes: 'Performance optimization', is_breaking: false, released_at: new Date() },
        { app_id: 'android-partner', version: '1.9.0', build: '92', environment: 'development', notes: 'Analytics dashboard', is_breaking: false, released_at: new Date() }
    ];
    
    await db.collection('releases').insertMany(initialReleases);
    console.log('✅ Seeded initial data');
}

// =============================================
// API Routes
// =============================================
// Verify passkey
app.post('/api/auth', async (req, res) => {
    try {
        const { passkey } = req.body;
        
        if (!passkey) {
            return res.status(400).json({ success: false, error: 'Passkey required' });
        }

        const setting = await db.collection('settings').findOne({ key: 'passkey' });
        
        if (passkey === setting.value) {
            return res.json({ success: true });
        } else {
            return res.status(401).json({ success: false, error: 'Invalid passkey' });
        }
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});
// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', database: db ? 'connected' : 'disconnected' });
});

// Get all releases
app.get('/api/releases', async (req, res) => {
    try {
        const releases = await db.collection('releases')
            .find({})
            .sort({ released_at: -1 })
            .toArray();
        res.json(releases);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get single release
app.get('/api/releases/:id', async (req, res) => {
    try {
        const release = await db.collection('releases').findOne({ 
            _id: new ObjectId(req.params.id) 
        });
        if (!release) {
            return res.status(404).json({ error: 'Release not found' });
        }
        res.json(release);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create new release
app.post('/api/releases', async (req, res) => {
    try {
        const { app_id, version, build, environment, notes, is_breaking } = req.body;
        
        if (!app_id || !version || !build || !environment) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Check if release exists for this app+environment
        const existing = await db.collection('releases').findOne({ app_id, environment });
        
        if (existing) {
            // Update existing
            await db.collection('releases').updateOne(
                { _id: existing._id },
                { 
                    $set: { 
                        version, 
                        build, 
                        notes: notes || '', 
                        is_breaking: is_breaking || false,
                        released_at: new Date()
                    } 
                }
            );
            const updated = await db.collection('releases').findOne({ _id: existing._id });
            res.json(updated);
        } else {
            // Create new
            const newRelease = {
                app_id,
                version,
                build,
                environment,
                notes: notes || '',
                is_breaking: is_breaking || false,
                released_at: new Date(),
                created_at: new Date()
            };
            
            const result = await db.collection('releases').insertOne(newRelease);
            newRelease._id = result.insertedId;
            res.status(201).json(newRelease);
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update release
app.put('/api/releases/:id', async (req, res) => {
    try {
        const { version, build, notes, is_breaking } = req.body;
        
        const result = await db.collection('releases').updateOne(
            { _id: new ObjectId(req.params.id) },
            { 
                $set: { 
                    version, 
                    build, 
                    notes: notes || '', 
                    is_breaking: is_breaking || false,
                    released_at: new Date()
                } 
            }
        );
        
        if (result.matchedCount === 0) {
            return res.status(404).json({ error: 'Release not found' });
        }
        
        const updated = await db.collection('releases').findOne({ 
            _id: new ObjectId(req.params.id) 
        });
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete release
app.delete('/api/releases/:id', async (req, res) => {
    try {
        const result = await db.collection('releases').deleteOne({ 
            _id: new ObjectId(req.params.id) 
        });
        
        if (result.deletedCount === 0) {
            return res.status(404).json({ error: 'Release not found' });
        }
        
        res.json({ message: 'Deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get breaking releases only
app.get('/api/releases/filter/breaking', async (req, res) => {
    try {
        const releases = await db.collection('releases')
            .find({ is_breaking: true })
            .sort({ released_at: -1 })
            .toArray();
        res.json(releases);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Serve frontend for all other routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Start server
connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`🚀 Server running at http://localhost:${PORT}`);
    });
});
