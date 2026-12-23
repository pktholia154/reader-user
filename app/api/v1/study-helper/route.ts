import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const HelperRequestSchema = z.object({
  bookTitle: z.string().min(1).max(200),
  chapterTitle: z.string().min(1).max(200),
  chapterSummary: z.string().max(1000).default(''),
  question: z.string().min(3).max(800),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = HelperRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please provide a clear academic question.' },
        { status: 400, headers: { 'Cache-Control': 'private, no-store' } }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return NextResponse.json(
        {
          error:
            'Configure GEMINI_API_KEY in Settings > Secrets to enable the interactive Concept Tutor.',
        },
        { status: 503, headers: { 'Cache-Control': 'private, no-store' } }
      );
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const { bookTitle, chapterTitle, chapterSummary, question } = parsed.data;
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a concise, rigorous university tutor inside the MegaRead textbook reader. Give clear step-by-step academic derivations and intuition in plain text under 180 words.',
      input: `Textbook: ${bookTitle}\nChapter: ${chapterTitle}\nSummary: ${chapterSummary}\n\nStudent Question: ${question}`,
      generation_config: {
        thinking_level: 'high',
      },
      store: false,
    });

    const answer =
      interaction.output_text?.trim() ||
      'No explanation was generated. Please refine your question and try again.';

    return NextResponse.json(
      { ok: true, answer },
      { status: 200, headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Tutor request failed.';
    return NextResponse.json(
      { error: message },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
}
