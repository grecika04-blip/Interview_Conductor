import mongoose from 'mongoose';

const InterviewSchema = new mongoose.Schema({
  companyName: {
    type: String,
    required: true,
  },
  jobTitle: {
    type: String,
    required: true,
  },
  jobDescription: {
    type: String,
  },
  questions: [{
    questionText: {
      type: String,
      required: true,
    },
    wordLimit: {
      type: Number,
      default: 200,
    },
    timeLimit: {
      type: Number, // in seconds
      default: 60,
    },
  }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.models.Interview || mongoose.model('Interview', InterviewSchema);
