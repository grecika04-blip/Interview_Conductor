import dbConnect from '@/lib/db';
import Interview from '@/models/Interview';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    await dbConnect();
    const { companyName, jobTitle, jobDescription, questions } = await request.json();

    if (!companyName || !jobTitle || !questions || !Array.isArray(questions)) {
      return NextResponse.json(
        { error: 'Invalid input data' },
        { status: 400 }
      );
    }

    // Validate question structure
    const formattedQuestions = questions.map(q => ({
      questionText: q.questionText,
      wordLimit: q.wordLimit || 200,
      timeLimit: q.timeLimit || 60,
    }));

    const interview = await Interview.create({
      companyName,
      jobTitle,
      jobDescription,
      questions: formattedQuestions,
    });

    return NextResponse.json({ _id: interview._id }, { status: 201 });
  } catch (error) {
    console.error('Error creating interview:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
