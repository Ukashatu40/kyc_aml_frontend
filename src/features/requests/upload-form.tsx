'use client';

import { zodResolver } from '@/lib/forms/resolver';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { Field, inputClass } from '@/components/forms/field';
import { useUploadDocument } from '@/lib/api/hooks';
import { asAppError } from '@/lib/api/errors';
import { DOCUMENT_LABEL, type DocumentType } from '@/lib/format/labels';

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ['application/pdf', 'image/jpeg', 'image/png'];

const schema = z.object({
  documentType: z.string().min(1, 'Choose the document you are uploading.'),
  file: z
    .custom<FileList>((v) => v instanceof FileList && v.length > 0, 'Choose a file to upload.')
    .refine((v) => (v?.[0]?.size ?? 0) <= MAX_FILE_BYTES, 'The file is larger than 5 MB.')
    .refine((v) => ACCEPTED.includes(v?.[0]?.type ?? ''), 'Upload a PDF, JPEG or PNG file.'),
});
type FormValues = z.infer<typeof schema>;

function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * Uploading runs the whole verification synchronously on the server, so it can take a while; the
 * button stays disabled and the message says so, and a double submit is impossible.
 */
export function UploadForm({
  requestId,
  customerId,
  missing,
}: {
  requestId: string;
  customerId: string;
  missing: DocumentType[];
}) {
  const upload = useUploadDocument(requestId);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { documentType: missing[0] ?? '' },
  });
  const { errors } = form.formState;
  const serverError = upload.error ? asAppError(upload.error) : null;

  const onSubmit = form.handleSubmit(async (values) => {
    const file = values.file[0];
    if (!file) return;
    upload.mutate(
      {
        customerId,
        documentType: values.documentType as DocumentType,
        fileBase64: await toBase64(file),
      },
      { onSuccess: () => form.reset({ documentType: missing[0] ?? '' }) },
    );
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Field
        label="Document"
        error={errors.documentType?.message ?? serverError?.fieldErrors.documentType}
      >
        {(p) => (
          <select {...p} {...form.register('documentType')} className={inputClass}>
            {missing.map((d) => (
              <option key={d} value={d}>
                {DOCUMENT_LABEL[d]}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field
        label="File"
        hint="PDF, JPEG or PNG, up to 5 MB."
        error={(errors.file?.message as string | undefined) ?? serverError?.fieldErrors.fileBase64}
      >
        {(p) => (
          <input
            {...p}
            {...form.register('file')}
            type="file"
            accept={ACCEPTED.join(',')}
            className={inputClass}
          />
        )}
      </Field>

      {serverError ? <ErrorState error={serverError} title="The upload didn’t go through" /> : null}
      {upload.isPending ? (
        <p role="status" className="text-sm text-ink-muted">
          Uploading and verifying. This can take up to a minute; keep this page open.
        </p>
      ) : null}
      {upload.isSuccess ? (
        <p role="status" className="text-sm text-verified">
          {upload.data.allRequiredDocumentsPresent
            ? 'Upload received. All required documents are in, so verification has run.'
            : 'Upload received. More documents are still needed.'}
        </p>
      ) : null}

      <Button type="submit" pending={upload.isPending} pendingLabel="Uploading…">
        Upload document
      </Button>
    </form>
  );
}
