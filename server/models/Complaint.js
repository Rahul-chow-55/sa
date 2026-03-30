import mongoose from 'mongoose';

const ComplaintSchema = new mongoose.Schema({
  uan: { type: String, required: true },
  worker: { type: String, default: 'Ramesh Kumar' },
  issue: { type: String, required: true },
  details: { type: String, required: true },
  status: { type: String, enum: ['pending', 'resolved'], default: 'pending' },
  audioURL: { type: String, default: null },
  imageURL: { type: String, default: null },
  date: { type: String, default: () => new Date().toLocaleDateString() },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Complaint', ComplaintSchema);
