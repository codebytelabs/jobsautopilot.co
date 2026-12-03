export type FileInputDoc = Document & {
  defaultView: { File: typeof File; DataTransfer?: typeof DataTransfer } | null;
};

export function buildPdfFile(
  bytes: ArrayBuffer,
  filename: string,
  FileCtor: typeof File,
): File {
  return new FileCtor([bytes], filename, { type: 'application/pdf' });
}

function assignFileList(input: HTMLInputElement, file: File): void {
  const list = {
    0: file,
    length: 1,
    item: (index: number) => (index === 0 ? file : null),
  } as FileList;
  Object.defineProperty(input, 'files', { configurable: true, value: list });
}

export function attachFileToInput(
  doc: FileInputDoc,
  inputSelector: string,
  file: File,
): boolean {
  const view = doc.defaultView;
  if (!view) return false;
  const input = doc.querySelector(inputSelector);
  if (!input || input.tagName !== 'INPUT' || input.getAttribute('type') !== 'file') return false;
  const fileInput = input as HTMLInputElement;
  const DataTransferCtor = view.DataTransfer;
  if (typeof DataTransferCtor === 'function') {
    const transfer = new DataTransferCtor();
    transfer.items.add(file);
    fileInput.files = transfer.files;
  } else {
    assignFileList(fileInput, file);
  }
  const EventCtor = view.Event ?? Event;
  fileInput.dispatchEvent(new EventCtor('input', { bubbles: true }));
  fileInput.dispatchEvent(new EventCtor('change', { bubbles: true }));
  return fileInput.files.length === 1;
}