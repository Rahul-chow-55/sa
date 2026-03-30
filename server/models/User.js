import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  phoneNumber: { type: String, unique: true, sparse: true }, // For workers
  adminId: { type: String, unique: true, sparse: true },     // For admins
  password: { type: String },                               // For admins (hashed in real app, plain for demo)
  role: { type: String, enum: ['worker', 'admin'], default: 'worker' },
  uan: { type: String },
  name: { type: String },
  job: { type: String },
  income: { type: String },
  onboarded: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
export default User;
