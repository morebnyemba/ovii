'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check, Clock, FileText, ImageUp, Lock, MapPin, Phone, ShieldCheck, Upload, X, XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { unwrapList } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { useUserStore } from '@/lib/store/useUserStore';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Modal } from '@/components/ui/modal';
import { cn } from '@/lib/utils';

/**
 * Rolling 24-hour send limits per verification level.
 * Must mirror TRANSACTION_LIMITS in ovii_backend/settings.py.
 */
const DAILY_LIMIT = ['$0', '$100', '$1,000', '$10,000'];

interface KYCDocument {
  id: number;
  document_type: 'ID_CARD' | 'PASSPORT' | 'UTILITY_BILL';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  uploaded_at: string;
}

interface Tier {
  level: number;
  name: string;
  how: string;
  perks: string[];
  icon: React.ComponentType<{ className?: string }>;
  documentType?: KYCDocument['document_type'];
  documentLabel?: string;
  tips?: string[];
}

const TIERS: Tier[] = [
  { level: 1, name: 'Phone verified', how: 'Done automatically when you sign up with an OTP.', perks: ['Send, receive and pay', `Send up to ${DAILY_LIMIT[1]} a day`], icon: Phone },
  {
    level: 2, name: 'Identity verified', how: 'Upload a clear photo of your national ID. Usually reviewed within 24 hours.',
    perks: [`Send up to ${DAILY_LIMIT[2]} a day`, 'Unlocks business features'], icon: FileText,
    documentType: 'ID_CARD', documentLabel: 'National ID',
    tips: ['All four corners visible', 'No glare or blur', 'Details must be readable'],
  },
  {
    level: 3, name: 'Address verified', how: 'Upload a utility bill or bank statement from the last 3 months.',
    perks: [`Send up to ${DAILY_LIMIT[3]} a day`, 'Priority support'], icon: MapPin,
    documentType: 'UTILITY_BILL', documentLabel: 'Utility bill',
    tips: ['Dated within the last 3 months', 'Shows your full name', 'Address must match your profile'],
  },
];

const MAX_BYTES = 2 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png'];

export default function KYCPage() {
  const { user, _hasHydrated, fetchUser } = useUserStore();
  const [documents, setDocuments] = useState<KYCDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadFor, setUploadFor] = useState<Tier | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const fetchDocuments = useCallback(async () => {
    try {
      const { data } = await api.get('/users/kyc-documents/');
      setDocuments(unwrapList<KYCDocument>(data));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load your documents.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (_hasHydrated && user) fetchDocuments();
  }, [_hasHydrated, user, fetchDocuments]);

  // Release object URLs for previews.
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  // Latest document of each type (a rejected doc may be followed by a new upload).
  const latest = useMemo(() => {
    const map = new Map<string, KYCDocument>();
    for (const d of [...documents].sort((a, b) => +new Date(a.uploaded_at) - +new Date(b.uploaded_at))) {
      map.set(d.document_type, d);
    }
    return map;
  }, [documents]);

  const level = Number(user?.verification_level ?? 0);

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (!TYPES.includes(f.type)) return toast.error('Please choose a JPG or PNG photo.');
    if (f.size > MAX_BYTES) return toast.error('That photo is over 2 MB. Try a smaller one.');
    setFile(f);
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(f);
    });
  };

  const closeUpload = () => {
    if (uploading) return;
    setUploadFor(null);
    setFile(null);
    setPreview(null);
  };

  const upload = async () => {
    if (!file || !uploadFor?.documentType) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('document_image', file);
      fd.append('document_type', uploadFor.documentType);
      await api.post('/users/kyc-documents/', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Uploaded! We’ll review it shortly.');
      setUploading(false);
      closeUpload();
      fetchDocuments();
      fetchUser();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Upload failed. Please try again.'));
      setUploading(false);
    }
  };

  if (!_hasHydrated || !user) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-40 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Verification" description="Verify your identity to send more and unlock business features." />

      {/* Current status */}
      <section className="bg-ovii-card-gradient relative overflow-hidden rounded-3xl p-6 text-foreground shadow-card-hover sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-foreground/70">Your daily send limit</p>
            <p className="mt-1 text-4xl font-bold tabular-nums">{DAILY_LIMIT[level] ?? '$0'}</p>
            <p className="mt-1 text-sm text-foreground/70">Level {level} of 3 · rolling 24 hours</p>
          </div>
          <span className="flex size-12 items-center justify-center rounded-2xl bg-foreground/10 text-ovii-mint">
            <ShieldCheck className="size-6" />
          </span>
        </div>
        <div className="mt-6 flex gap-2">
          {[1, 2, 3].map((l) => (
            <motion.span
              key={l}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: l * 0.1 }}
              style={{ originX: 0 }}
              className={cn('h-2 flex-1 rounded-full', l <= level ? 'bg-ovii-gold' : 'bg-foreground/15')}
            />
          ))}
        </div>
        {level < 3 && (
          <p className="mt-4 text-sm text-foreground/80">
            Next: <span className="font-semibold text-foreground">{TIERS[level]?.name}</span> raises your limit to{' '}
            <span className="font-semibold text-ovii-gold">{DAILY_LIMIT[level + 1]}</span> a day.
          </p>
        )}
      </section>

      {/* Tiers */}
      <ol className="relative space-y-4">
        {TIERS.map((tier, i) => {
          const doc = tier.documentType ? latest.get(tier.documentType) : undefined;
          const done = level >= tier.level;
          const pending = !done && doc?.status === 'PENDING';
          const rejected = !done && doc?.status === 'REJECTED';
          const available = !done && !pending && level >= tier.level - 1;
          const locked = !done && !pending && !available;

          return (
            <motion.li
              key={tier.level}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className={cn(
                'rounded-3xl border bg-card p-5 shadow-card sm:p-6',
                available ? 'border-ovii-gold/60 ring-4 ring-ovii-gold/10' : 'border-border/70',
                locked && 'opacity-60'
              )}
            >
              <div className="flex items-start gap-4">
                <span
                  className={cn(
                    'flex size-12 shrink-0 items-center justify-center rounded-2xl',
                    done ? 'bg-success/12 text-success' : pending ? 'bg-warning/12 text-warning' : available ? 'bg-ovii-gold/20 text-foreground' : 'bg-secondary text-muted-foreground'
                  )}
                >
                  {done ? <Check className="size-6" /> : locked ? <Lock className="size-5" /> : <tier.icon className="size-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-foreground">Level {tier.level} · {tier.name}</h3>
                    {done && <Badge variant="success"><Check /> Verified</Badge>}
                    {pending && <Badge variant="warning"><Clock /> In review</Badge>}
                    {rejected && <Badge variant="danger"><XCircle /> Not approved</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {pending ? 'We’re reviewing your document. You’ll be notified when it’s done.' : rejected ? 'Your last upload couldn’t be approved. Please upload a clearer photo.' : tier.how}
                  </p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {tier.perks.map((p) => (
                      <li key={p} className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-foreground">{p}</li>
                    ))}
                  </ul>
                  {tier.documentType && (available || rejected) && (
                    <Button variant="gold" className="mt-4" onClick={() => setUploadFor(tier)} disabled={loading}>
                      <Upload /> Upload {tier.documentLabel?.toLowerCase()}
                    </Button>
                  )}
                  {locked && <p className="mt-3 text-xs text-muted-foreground">Complete level {tier.level - 1} first.</p>}
                </div>
              </div>
            </motion.li>
          );
        })}
      </ol>

      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
        <Lock className="size-3.5" /> Documents are encrypted and only used to verify your identity.
      </p>

      <Modal
        open={!!uploadFor}
        onClose={closeUpload}
        locked={uploading}
        title={`Upload ${uploadFor?.documentLabel?.toLowerCase() ?? 'document'}`}
        description="JPG or PNG, up to 2 MB."
      >
        {uploadFor && (
          <div className="space-y-4">
            <input ref={inputRef} type="file" accept="image/jpeg,image/png" capture="environment" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
            {preview ? (
              <div className="relative overflow-hidden rounded-2xl border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Selected document preview" className="max-h-64 w-full object-contain bg-secondary" />
                <button
                  type="button"
                  onClick={() => { setFile(null); setPreview(null); }}
                  className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-foreground"
                  aria-label="Remove photo"
                  disabled={uploading}
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => { e.preventDefault(); setDragOver(false); pick(e.dataTransfer.files?.[0]); }}
                className={cn(
                  'flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors',
                  dragOver ? 'border-ovii-gold bg-ovii-gold/10' : 'border-border hover:border-ovii-gold/60 hover:bg-secondary/50'
                )}
              >
                <ImageUp className="size-8 text-muted-foreground" />
                <span className="font-semibold text-foreground">Take a photo or choose a file</span>
                <span className="text-xs text-muted-foreground">or drag it here</span>
              </button>
            )}
            {uploadFor.tips && (
              <ul className="grid gap-1.5 text-sm text-muted-foreground">
                {uploadFor.tips.map((t) => (
                  <li key={t} className="flex items-center gap-2"><Check className="size-4 text-success" /> {t}</li>
                ))}
              </ul>
            )}
            <Button variant="gold" size="lg" block disabled={!file} loading={uploading} onClick={upload}>
              Submit for review
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
