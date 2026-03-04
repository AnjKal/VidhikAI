
'use client';
import { useState } from 'react';
import { CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileUp, FileText, Bot, Plus, Minus, Pencil, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Document, HistoryItem } from '@/lib/history';
import type { CompareDocumentsOutput } from '@/ai/flows/compare';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { GradientCard } from './ui/gradient-card';
import { ScrollAnimation } from './ui/scroll-animation';
import { useAuth } from '@/auth';

export type FileSlot = 'A' | 'B';

type DocumentComparisonProps = {
  session: Extract<HistoryItem, { type: 'compare' }> | null;
  pendingDocA: Document | null;
  pendingDocB: Document | null;
  onDocumentUploaded: (slot: FileSlot, doc: Document) => void;
};

function FilePlaceholder({
  slot,
  authFetch,
  onFileUpload,
  onError,
}: {
  slot: FileSlot;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  onFileUpload: (slot: FileSlot, file: Document) => void;
  onError: (msg: string) => void;
}) {
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';

    const reader = new FileReader();
    reader.onload = async (e) => {
      setIsUploading(true);
      try {
        const dataUrl = e.target?.result as string;
        const res = await authFetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, dataUrl }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error || 'Upload failed');
        onFileUpload(slot, { name: file.name, url: json.url, s3Key: json.key, mimeType: json.mimeType });
      } catch (err: any) {
        onError(err?.message || 'Upload failed');
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <label className="flex h-full w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border p-8 text-center transition-colors hover:border-primary/50">
      {isUploading ? (
        <>
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="mt-4 text-sm text-muted-foreground">Uploading...</p>
        </>
      ) : (
        <>
          <FileUp className="h-10 w-10 text-muted-foreground" />
          <h3 className="mt-4 font-semibold">Upload Document {slot}</h3>
          <p className="mt-1 text-sm text-muted-foreground">Click or drag file here</p>
        </>
      )}
      <input type="file" className="sr-only" onChange={handleFileChange} disabled={isUploading} />
    </label>
  );
}

function FileDisplay({ file }: { file: Document }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center rounded-lg border bg-card p-8 text-center">
      <FileText className="h-10 w-10 text-primary" />
      <h3 className="mt-4 font-semibold truncate max-w-full" title={file.name}>{file.name}</h3>
      <p className="mt-1 text-sm text-muted-foreground">Uploaded</p>
    </div>
  );
}

export function ComparisonResults({ results }: { results: CompareDocumentsOutput }) {
  return (
    <ScrollAnimation>
      <GradientCard className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot />
            Comparison Report
          </CardTitle>
        </CardHeader>
        <CardContent className="prose prose-sm dark:prose-invert max-w-none space-y-4">
          <div>
            <h3>Summary of Changes</h3>
            <p>{results.summary}</p>
          </div>
          <Accordion type="multiple" className="w-full">
            <AccordionItem value="new">
              <AccordionTrigger>
                <h4 className="flex items-center gap-2 font-semibold text-green-600"><Plus /> New Clauses</h4>
              </AccordionTrigger>
              <AccordionContent>
                <ul className="list-disc pl-5 space-y-2">
                  {results.newClauses.map((item, i) => (
                    <li key={`new-${i}`}><strong>{item.clause}:</strong> {item.description}</li>
                  ))}
                </ul>
                {results.newClauses.length === 0 && <p className="text-muted-foreground">No new clauses found.</p>}
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="changed">
              <AccordionTrigger>
                <h4 className="flex items-center gap-2 font-semibold text-yellow-600"><Pencil /> Changed Terms</h4>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4">
                  {results.changedTerms.map((item, i) => (
                    <div key={`changed-${i}`} className="rounded-md border p-4">
                      <p className="font-semibold">{item.clause}</p>
                      <p className="text-sm"><strong>Change:</strong> {item.change_description}</p>
                      <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                        <div className="bg-red-50 p-2 rounded dark:bg-red-900/20">
                          <strong className="text-red-700 dark:text-red-400">Old Text:</strong> {item.documentA_details}
                        </div>
                        <div className="bg-green-50 p-2 rounded dark:bg-green-900/20">
                          <strong className="text-green-700 dark:text-green-400">New Text:</strong> {item.documentB_details}
                        </div>
                      </div>
                    </div>
                  ))}
                  {results.changedTerms.length === 0 && <p className="text-muted-foreground">No changed terms found.</p>}
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="deleted">
              <AccordionTrigger>
                <h4 className="flex items-center gap-2 font-semibold text-red-600"><Minus /> Deleted Clauses</h4>
              </AccordionTrigger>
              <AccordionContent>
                <ul className="list-disc pl-5 space-y-2">
                  {results.deletedClauses.map((item, i) => (
                    <li key={`del-${i}`}><strong>{item.clause}:</strong> {item.description}</li>
                  ))}
                </ul>
                {results.deletedClauses.length === 0 && <p className="text-muted-foreground">No deleted clauses found.</p>}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      </GradientCard>
    </ScrollAnimation>
  );
}

export default function DocumentComparison({ session, pendingDocA, pendingDocB, onDocumentUploaded }: DocumentComparisonProps) {
  const { toast } = useToast();
  const auth = useAuth();

  const authFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const token = await auth.getIdToken();
    const headers = new Headers(init?.headers);
    headers.set('Authorization', `Bearer ${token}`);
    return fetch(input, { ...init, headers });
  };

  const handleUploadError = (msg: string) => {
    toast({ title: 'Upload Error', description: msg, variant: 'destructive' });
  };

  // ── Results view: session loaded from history ────────────────────────────────
  if (session) {
    return (
      <div className="h-full overflow-auto">
        <ScrollAnimation>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <GradientCard><FileDisplay file={session.documentA} /></GradientCard>
            <GradientCard><FileDisplay file={session.documentB} /></GradientCard>
          </div>
        </ScrollAnimation>
        {session.comparison && <ComparisonResults results={session.comparison} />}
      </div>
    );
  }

  // ── Upload view: no session yet ──────────────────────────────────────────────
  return (
    <div className="flex h-full flex-col items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        <p className="mb-4 text-center text-sm text-muted-foreground">
          Upload both documents to begin. They will be saved to your history automatically.
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <GradientCard className="h-56">
            {pendingDocA
              ? <FileDisplay file={pendingDocA} />
              : <FilePlaceholder slot="A" authFetch={authFetch} onFileUpload={onDocumentUploaded} onError={handleUploadError} />}
          </GradientCard>
          <GradientCard className="h-56">
            {pendingDocB
              ? <FileDisplay file={pendingDocB} />
              : <FilePlaceholder slot="B" authFetch={authFetch} onFileUpload={onDocumentUploaded} onError={handleUploadError} />}
          </GradientCard>
        </div>
        {(pendingDocA || pendingDocB) && !(pendingDocA && pendingDocB) && (
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Now upload the {pendingDocA ? 'second' : 'first'} document.
          </p>
        )}
      </div>
    </div>
  );
}
