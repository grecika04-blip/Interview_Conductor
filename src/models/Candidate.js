import mongoose from 'mongoose';

const CandidateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
  },
  interviewId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Interview',
    required: true,
  },
  status: {
    type: String,
    enum: ['Pending', 'Completed', 'Terminated'],
    default: 'Pending',
  },
  violationCount: {
    type: Number,
    default: 0,
  },
  violationLogs: [{
    type: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  }],
  answers: [{
    question: String,
    answer: String,
  }],
  pdfReport: {
    type: Buffer,
  },
  pdfName: {
    type: String,
  },
});

export default mongoose.models.Candidate || mongoose.model('Candidate', CandidateSchema);
