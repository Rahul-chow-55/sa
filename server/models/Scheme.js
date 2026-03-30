import mongoose from 'mongoose';

const SchemeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  eligibility: { type: String, default: '' },
  benefit: { type: String, default: '' },
  category: { type: String, default: 'insurance' },
  status: { type: String, default: 'active' },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Scheme', SchemeSchema);
