import { NextResponse } from 'next/server';
import { z } from 'zod';
import { compareDocuments } from '@/ai/flows/compare';
import { verifyCognitoIdToken } from '@/server/cognito-auth';

const DocumentSchema = z.object({
	name: z.string(),
	url: z.string(),
	s3Key: z.string().min(1, 'Document must be uploaded to S3 before comparison.'),
	mimeType: z.string().optional(),
});

const CompareRequestSchema = z.object({
	documentA: DocumentSchema,
	documentB: DocumentSchema,
});

export async function POST(req: Request) {
	console.log('[compare/route] POST /api/compare received');
	try {
		await verifyCognitoIdToken(req.headers.get('authorization'));

		const rawBody = await req.json();
		console.log('[compare/route] raw body — docA:', rawBody?.documentA?.name, '— docB:', rawBody?.documentB?.name);

		const body = CompareRequestSchema.parse(rawBody);
		console.log('[compare/route] schema parse OK — docA s3Key:', body.documentA.s3Key, '— docB s3Key:', body.documentB.s3Key);

		console.log('[compare/route] calling compareDocuments...');
		const result = await compareDocuments(body);
		console.log('[compare/route] compareDocuments succeeded — summary length:', result.summary?.length, '— newClauses:', result.newClauses?.length, '— changedTerms:', result.changedTerms?.length, '— deletedClauses:', result.deletedClauses?.length);

		return NextResponse.json(result);
	} catch (err: any) {
		console.error('[compare/route] ERROR:', err);
		const message = err?.message ?? 'Compare failed';
		const status = message.includes('Authorization') ? 401 : 400;
		return NextResponse.json(
			{ error: message },
			{ status }
		);
	}
}
