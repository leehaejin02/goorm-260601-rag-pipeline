import { useEffect, useState } from 'react';
import { FileUp, Loader2 } from 'lucide-react';
import { fetchSampleManifest, parsePdfFile, buildUploadedDocument } from '@/lib/api';
import type { SampleManifestEntry } from '@/types/rag';
import { cn } from '@/lib/utils';

interface SampleSelectorProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
  onUpload: (doc: ReturnType<typeof buildUploadedDocument>) => void;
  disabled?: boolean;
}

export function SampleSelector({
  selectedId,
  onSelect,
  onUpload,
  disabled,
}: SampleSelectorProps) {
  const [samples, setSamples] = useState<SampleManifestEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSampleManifest()
      .then(setSamples)
      .catch((e) => setError(e instanceof Error ? e.message : '샘플 로드 실패'))
      .finally(() => setLoading(false));
  }, []);

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('PDF 파일만 업로드할 수 있습니다.');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const text = await parsePdfFile(file);
      onUpload(buildUploadedDocument(file, text));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'PDF 파싱 실패');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        샘플 목록 불러오는 중…
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {samples.map((sample) => (
          <button
            key={sample.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(sample.id)}
            className={cn(
              'rounded-lg border p-4 text-left transition-colors min-w-[220px] max-w-[280px]',
              selectedId === sample.id
                ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                : 'border-border hover:border-primary/40 hover:bg-muted/50',
              disabled && 'opacity-50 cursor-not-allowed'
            )}
          >
            <p className="font-semibold text-sm">{sample.title}</p>
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{sample.description}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              {sample.charCount.toLocaleString()}자 · REF/{sample.fileName}
            </p>
          </button>
        ))}

        <label
          className={cn(
            'flex min-w-[220px] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed p-4 transition-colors hover:border-primary/40 hover:bg-muted/30',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          <input
            type="file"
            accept=".pdf"
            className="hidden"
            disabled={disabled || uploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          ) : (
            <FileUp className="h-6 w-6 text-muted-foreground" />
          )}
          <span className="mt-2 text-sm font-medium">PDF 직접 업로드</span>
          <span className="text-xs text-muted-foreground">선택 사항</span>
        </label>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
