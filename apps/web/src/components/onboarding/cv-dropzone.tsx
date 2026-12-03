'use client';

import type { ReactElement } from 'react';

export function CvDropzone({ onFile }: { onFile: (file: File) => void }): ReactElement {
  return (
    <label htmlFor="cv-file">
      CV file
      <input
        id="cv-file"
        type="file"
        accept="application/pdf,.docx"
        onChange={(event) => takeFile(event.target.files, onFile)}
      />
    </label>
  );
}

function takeFile(files: FileList | null, onFile: (file: File) => void): void {
  const file = files?.item(0);
  if (file) onFile(file);
}
