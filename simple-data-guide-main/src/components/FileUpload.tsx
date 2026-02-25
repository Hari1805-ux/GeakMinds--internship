import { useCallback, useState } from "react";
import { Upload, FileSpreadsheet } from "lucide-react";

interface FileUploadProps {
  onFileLoaded: (headers: string[], data: string[][]) => void;
  isLoading: boolean;
}

const FileUpload = ({ onFileLoaded, isLoading }: FileUploadProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setFileName(file.name);
      const Papa = await import("papaparse");
      Papa.default.parse(file, {
        complete: (results) => {
          const raw = results.data as string[][];
          if (raw.length < 2) return;
          const headers = raw[0];
          const data = raw.slice(1).filter((row) => row.some((cell) => cell !== ""));
          onFileLoaded(headers, data);
        },
        skipEmptyLines: true,
      });
    },
    [onFileLoaded]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file && file.name.endsWith(".csv")) handleFile(file);
    },
    [handleFile]
  );

  const onFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  return (
    <div
      className={`drop-zone ${isDragging ? "drop-zone-active" : ""} flex flex-col items-center justify-center gap-5 p-12 cursor-pointer transition-all`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={onDrop}
      onClick={() => document.getElementById("csv-input")?.click()}
    >
      <input
        id="csv-input"
        type="file"
        accept=".csv"
        className="hidden"
        onChange={onFileInput}
      />
      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
        {fileName ? (
          <FileSpreadsheet className="w-8 h-8 text-primary" />
        ) : (
          <Upload className="w-8 h-8 text-primary" />
        )}
      </div>
      {isLoading ? (
        <div className="flex flex-col items-center gap-2">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Analyzing…</p>
        </div>
      ) : fileName ? (
        <div className="flex flex-col items-center gap-1">
          <p className="text-sm font-medium text-foreground font-mono">{fileName}</p>
          <p className="text-xs text-muted-foreground">Click or drop to replace</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1">
          <p className="text-sm font-medium text-foreground">
            Drop your CSV file here
          </p>
          <p className="text-xs text-muted-foreground">
            or click to browse
          </p>
        </div>
      )}
    </div>
  );
};

export default FileUpload;
