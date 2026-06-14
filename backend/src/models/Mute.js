import mongoose from 'mongoose';

const MuteSchema = new mongoose.Schema({
  muter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  muted: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

MuteSchema.index({ muter: 1, muted: 1 }, { unique: true });

const Mute = mongoose.model('Mute', MuteSchema);
export default Mute;
