import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import twilio from 'twilio';

// Models
import Complaint from './models/Complaint.js';
import Scheme from './models/Scheme.js';
import User from './models/User.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({ origin: '*' })); // Permissive CORS for development
app.use(express.json({ limit: '50mb' }));

// Graceful handler for Chrome DevTools / extension requests to avoid noise
app.get('/.well-known/appspecific/com.chrome.devtools.json', (req, res) => {
  res.status(204).send(); // Send empty response to avoid 404
});

// MongoDB Connection
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/nyaya_saathi';
mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Twilio Setup (Safely)
const sid = process.env.TWILIO_ACCOUNT_SID;
const token = process.env.TWILIO_AUTH_TOKEN;
let twilioClient = null;

if (sid && sid.startsWith('AC')) {
  twilioClient = twilio(sid, token);
  console.log('✅ Twilio (SMS) Service Initialized');
} else {
  console.log('⚠️  Twilio SID missing or invalid - SMS features will be disabled but the server will run.');
}

// ─── COMPLAINTS ENDPOINTS ───────────────────────────────────────

// Get all complaints
app.get('/api/complaints', async (req, res) => {
  try {
    const complaints = await Complaint.find().sort({ createdAt: -1 });
    if (complaints.length === 0) throw new Error("No data");
    res.json(complaints);
  } catch (err) {
    console.error("⚠️ Fetching complaints (Mock fallback triggered):", err.message);
    // Return mock complaints if DB is down for demo
    const mockComplaints = [
      { id: 'm1', issue: 'Unpaid Overtime for Week 4', details: 'Worked extra 3 hours every day but supervisor refused half payment.', status: 'pending', uan: '9876543210', date: '2026-03-29' },
      { id: 'm2', issue: 'Safety Gear Missing at Site B', details: 'No helmets or gloves provided. High risk of injury.', status: 'pending', uan: '9876543210', date: '2026-03-30' },
      { id: 'm3', issue: 'Verified Wage Settlement', details: 'Successfully received ₹2500 back wages.', status: 'resolved', uan: '9876543210', date: '2026-03-25' }
    ];
    res.json(mockComplaints);
  }
});

// Create complaint
app.post('/api/complaints', async (req, res) => {
  try {
    const newComplaint = new Complaint(req.body);
    await newComplaint.save();
    res.status(201).json(newComplaint);
  } catch (err) {
    console.warn("⚠️ Local DB Save failed, returning mock success for demo");
    res.status(201).json({ ...req.body, _id: Date.now().toString(), status: 'pending' });
  }
});

// Update complaint (e.g., Resolve)
app.patch('/api/complaints/:id', async (req, res) => {
  try {
    const updated = await Complaint.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updated);
  } catch (err) {
    res.json({ ...req.body, id: req.params.id }); 
  }
});

// ─── SCHEMES ENDPOINTS ─────────────────────────────────────────

// Get all schemes
app.get('/api/schemes', async (req, res) => {
  try {
    const schemes = await Scheme.find().sort({ createdAt: -1 });
    if (schemes.length === 0) throw new Error("No data found");
    res.json(schemes);
  } catch (err) {
    console.error("⚠️ Fetching schemes (Mock fallback triggered):", err.message);
    const mockSchemes = [
      { id: 's1', name: 'Pradhan Mantri Shram Yogi Maandhan', description: 'Old age protection and social security for unorganized workers.', eligibility: 'Ages 18-40, <₹15k/mo', category: 'pension' },
      { id: 's2', name: 'Ayushman Bharat (PM-JAY)', description: 'Secondary and tertiary hospitalization cover up to ₹5 lakh/family.', eligibility: 'Socio-economic criteria', category: 'health' },
      { id: 's3', name: 'Building & Construction Workers Welfare', description: 'Financial help for education, marriage, and home tools.', eligibility: 'Registered construction worker', category: 'welfare' }
    ];
    res.json(mockSchemes);
  }
});

// Create scheme
app.post('/api/schemes', async (req, res) => {
  try {
    const newScheme = new Scheme(req.body);
    await newScheme.save();
    res.status(201).json(newScheme);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete scheme
app.delete('/api/schemes/:id', async (req, res) => {
  try {
    await Scheme.findByIdAndDelete(req.params.id);
    res.status(204).send();
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ─── AUTH ENDPOINTS ──────────────────────────────────────────

// Worker Login/Register (Phone)
app.post('/api/auth/worker', async (req, res) => {
  const { phoneNumber } = req.body;
  try {
    let user = await User.findOne({ phoneNumber });
    if (!user) {
      user = new User({ phoneNumber, role: 'worker', uan: Math.floor(Math.random() * 10000000000).toString() });
      await user.save();
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin Login
app.post('/api/auth/admin', async (req, res) => {
  const { adminId, password } = req.body;
  try {
    const user = await User.findOne({ adminId, role: 'admin' });
    // Demo: check for "admin" / "saathi123" if no user exists in DB yet
    if (!user && adminId === 'admin' && password === 'saathi123') {
       return res.json({ adminId: 'admin', role: 'admin', name: 'Saathi Admin' });
    }
    
    if (user && user.password === password) {
      return res.json(user);
    }
    res.status(401).json({ error: 'Invalid admin credentials' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update/Onboard User
app.patch('/api/auth/user/:id', async (req, res) => {
  try {
    const updated = await User.findByIdAndUpdate(req.params.id, { ...req.body, onboarded: true }, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ─── Health check ──────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});

app.listen(PORT, () => {
  console.log(`🚀 API Server running on http://localhost:${PORT}`);
});
