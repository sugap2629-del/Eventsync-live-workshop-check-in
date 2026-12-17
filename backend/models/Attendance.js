const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    registration: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Registration',
      required: [true, 'Registration reference is required'],
      unique: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student reference is required'],
    },
    workshop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workshop',
      required: [true, 'Workshop reference is required'],
    },
    status: {
      type: String,
      enum: ['present', 'absent'],
      default: 'present',
    },
    checkInMethod: {
      type: String,
      enum: ['qr_scan', 'checkin_id', 'manual', 'self_code'],
      required: true,
      default: 'qr_scan',
    },
    checkedInAt: {
      type: Date,
      default: Date.now,
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

attendanceSchema.index({ student: 1, workshop: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
