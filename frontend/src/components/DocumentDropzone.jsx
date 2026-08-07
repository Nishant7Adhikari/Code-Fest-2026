import React, { useRef, useState } from 'react';
import { Upload, FileText, X, AlertTriangle, CheckCircle2, Image as ImageIcon, FileCode } from 'lucide-react';

const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.jpeg', '.jpg', '.png'];
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/jpg',
  'image/png'
];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export default function DocumentDropzone({
  docName,
  docIndex,
  files = [],
  onFilesAdd,
  onFileRemove
}) {
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [validationError, setValidationError] = useState(null);

  const validateAndAddFiles = (incomingFiles) => {
    setValidationError(null);
    const validFiles = [];
    let errorMsg = null;

    Array.from(incomingFiles).forEach((file) => {
      const ext = '.' + file.name.split('.').pop().toLowerCase();
      const isValidType = ALLOWED_EXTENSIONS.includes(ext) || ALLOWED_MIME_TYPES.includes(file.type);

      if (!isValidType) {
        errorMsg = `Invalid file format "${file.name}". Only .pdf, .docx, .jpeg, .jpg, and .png are allowed.`;
      } else if (file.size > MAX_FILE_SIZE_BYTES) {
        errorMsg = `File "${file.name}" exceeds the 5MB size limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`;
      } else {
        validFiles.push(file);
      }
    });

    if (errorMsg) {
      setValidationError(errorMsg);
    }

    if (validFiles.length > 0 && onFilesAdd) {
      onFilesAdd(validFiles);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndAddFiles(e.dataTransfer.files);
    }
  };

  const handleSelect = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndAddFiles(e.target.files);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024 * 1024) {
      return (bytes / 1024).toFixed(1) + ' KB';
    }
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const getFileIcon = (fileName) => {
    const ext = fileName.split('.').pop().toLowerCase();
    if (['jpg', 'jpeg', 'png'].includes(ext)) {
      return <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0" />;
    } else if (ext === 'pdf') {
      return <FileText className="w-4 h-4 text-rose-600 shrink-0" />;
    } else if (ext === 'docx') {
      return <FileCode className="w-4 h-4 text-blue-600 shrink-0" />;
    }
    return <FileText className="w-4 h-4 text-slate-500 shrink-0" />;
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
      {/* Document Label Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 font-bold text-xs flex items-center justify-center">
            {docIndex + 1}
          </span>
          <h5 className="font-bold text-slate-800 text-sm">{docName}</h5>
        </div>

        {files.length > 0 ? (
          <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            {files.length} {files.length === 1 ? 'file attached' : 'files attached'}
          </span>
        ) : (
          <span className="bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
            Required
          </span>
        )}
      </div>

      {/* Validation Error Alert */}
      {validationError && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-2.5 rounded-lg text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Dropzone Area */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all duration-200 ${
          dragActive
            ? 'border-amber-500 bg-amber-50'
            : files.length > 0
            ? 'border-emerald-300 bg-emerald-50/20 hover:border-emerald-400'
            : 'border-slate-300 bg-white hover:border-amber-400 hover:bg-amber-50/30'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.jpeg,.jpg,.png"
          onChange={handleSelect}
          className="hidden"
        />

        <div className="flex flex-col items-center gap-1.5">
          <div className="p-2 rounded-full bg-slate-100 text-slate-500">
            <Upload className="w-5 h-5" />
          </div>
          <p className="text-xs font-semibold text-slate-700">
            Click to choose or drag files for <span className="text-amber-600">{docName}</span>
          </p>
          <p className="text-[10px] text-slate-400">
            Supports <code className="text-slate-600">.pdf, .docx, .jpeg, .png</code> (Max 5MB per file)
          </p>
        </div>
      </div>

      {/* Attached Files List */}
      {files.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Uploaded Files ({files.length}):
          </p>
          <div className="space-y-1.5">
            {files.map((file, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-lg p-2.5 flex items-center justify-between shadow-xs hover:border-slate-300 transition"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  {getFileIcon(file.name)}
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-800 truncate" title={file.name}>
                      {file.name}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onFileRemove) onFileRemove(idx);
                  }}
                  className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition"
                  title="Remove file"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
