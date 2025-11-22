import dbConnect from '@/lib/db';
import Candidate from '@/models/Candidate';
import Interview from '@/models/Interview';
import { NextResponse } from 'next/server';
import PDFDocument from 'pdfkit';
import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';

export async function POST(request) {
  try {
    await dbConnect();
    const { name, email, interviewId, status, violations, answers } = await request.json();

    if (!name || !email || !interviewId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate interviewId
    if (!mongoose.Types.ObjectId.isValid(interviewId)) {
      return NextResponse.json(
        { error: 'Invalid Interview ID' },
        { status: 400 }
      );
    }

    // Fetch interview to get job title
    const interview = await Interview.findById(interviewId);
    const jobTitle = interview ? interview.jobTitle : 'Interview';

    // Generate PDF
    let pdfBuffer;
    try {
      pdfBuffer = await new Promise((resolve, reject) => {
        // Construct absolute path to font to avoid bundling issues
        const fontPath = path.join(process.cwd(), 'node_modules', 'pdfkit', 'js', 'data', 'Helvetica.afm');
        const boldFontPath = path.join(process.cwd(), 'node_modules', 'pdfkit', 'js', 'data', 'Helvetica-Bold.afm');
        
        // Check if font exists, otherwise fallback (though fallback might fail too if internal)
        const fontToUse = fs.existsSync(fontPath) ? fontPath : 'Helvetica';
        const boldFontToUse = fs.existsSync(boldFontPath) ? boldFontPath : 'Helvetica-Bold';

        const doc = new PDFDocument({ font: fontToUse });
        const buffers = [];

        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => resolve(Buffer.concat(buffers)));
        doc.on('error', reject);

        // PDF Content
        doc.fontSize(20).text(`Interview Report: ${name}`, { align: 'center' });
        doc.moveDown();
        doc.fontSize(14).text(`Job Title: ${jobTitle}`);
        doc.text(`Email: ${email}`);
        doc.text(`Status: ${status}`);
        doc.text(`Date: ${new Date().toLocaleDateString()}`);
        doc.moveDown();

        doc.fontSize(16).text('Violations:', { underline: true });
        if (violations && violations.length > 0) {
          violations.forEach((v) => {
            doc.fontSize(12).text(`- ${v.type} at ${new Date(v.timestamp).toLocaleTimeString()}`);
          });
        } else {
          doc.fontSize(12).text('No violations detected.');
        }
        doc.moveDown();

        doc.fontSize(16).text('Q&A:', { underline: true });
        if (answers && answers.length > 0) {
          answers.forEach((a, index) => {
            doc.moveDown(0.5);
            doc.fontSize(12).font(boldFontToUse).text(`Q${index + 1}: ${a.question}`);
            doc.fontSize(12).font(fontToUse).text(`A: ${a.answer || 'No answer provided'}`);
          });
        }

        doc.end();
      });
    } catch (pdfError) {
      console.error('PDF Generation Error:', pdfError);
      // Continue without PDF if generation fails, or handle appropriately
      // For now, let's throw to see the error
      throw new Error(`PDF Generation Failed: ${pdfError.message}`);
    }

    const dateStr = new Date().toISOString().split('T')[0];
    const safeName = name.replace(/[^a-z0-9]/gi, '_');
    const safeJob = jobTitle.replace(/[^a-z0-9]/gi, '_');
    
    const candidate = await Candidate.create({
      name,
      email,
      interviewId,
      status,
      violationCount: violations ? violations.length : 0,
      violationLogs: violations || [],
      answers: answers || [],
      pdfReport: pdfBuffer,
      pdfName: `${safeName}_${email}_${safeJob}_${dateStr}.pdf`,
    });

    return NextResponse.json({ success: true, candidateId: candidate._id }, { status: 201 });
  } catch (error) {
    console.error('Error submitting candidate:', error);
    return NextResponse.json(
      { error: 'Internal Server Error', details: error.message },
      { status: 500 }
    );
  }
}
