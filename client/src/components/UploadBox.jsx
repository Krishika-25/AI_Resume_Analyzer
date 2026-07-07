import { useState, useRef, useCallback } from 'react';
import { UploadCloud, FileText, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { MAX_FILE_SIZE_BYTES, MAX_FILE_SIZE_MB, ACCEPTED_FILE_TYPE } from '../utils/constants';

/**
 * Drag-and-drop resume upload component.
 * @param {(file: File) => Promise<void>} onUpload - Called with the validated file
 * @param {boolean} uploading - Whether an upload is currently in progress
 * @param {number} uploadProgress - 0-100 upload progress percentage
 */
const UploadBox = ({ onUpload, uploading, uploadProgress }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const inputRef = useRef(null);

  const validateFile = (file) => {
    if (!file) return false;

    if (file.type !== ACCEPTED_FILE_TYPE) {
      toast.error('Only PDF files are supported');
      return false;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error(`File size must not exceed ${MAX_FILE_SIZE_MB}MB`);
      return false;
    }

    return true;
  };

  const handleFile = (file) => {
    if (!validateFile(file)) return;
    setSelectedFile(file);
  };

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleFile(file);
  }, []);

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    handleFile(file);
  };

  const handleBrowseClick = () => {
    inputRef.current?.click();
  };

  const handleRemoveSelection = () => {
    setSelectedFile(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleConfirmUpload = async () => {
    if (!selectedFile) return;
    try {
      await onUpload(selectedFile);
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = '';
    } catch (error) {
      // Error toast already handled in useResumes hook
    }
  };

  return (
    <div className="w-full">
      {!selectedFile ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleBrowseClick}
          className={`border-2 border-dashed rounded-xl p-8 sm:p-12 text-center cursor-pointer transition-colors ${
            isDragging
              ? 'border-primary-500 bg-primary-50'
              : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={handleInputChange}
          />
          <UploadCloud className="w-12 h-12 mx-auto text-primary-500 mb-3" />
          <p className="font-medium text-gray-900">
            Drag and drop your resume here, or click to browse
          </p>
          <p className="text-sm text-gray-500 mt-1">
            PDF only, up to {MAX_FILE_SIZE_MB}MB
          </p>
        </div>
      ) : (
        <div className="border border-gray-200 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-primary-50 p-2 rounded-lg">
                <FileText className="w-6 h-6 text-primary-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900 text-sm">{selectedFile.name}</p>
                <p className="text-xs text-gray-500">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>
            {!uploading && (
              <button
                onClick={handleRemoveSelection}
                className="text-gray-400 hover:text-red-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {uploading && (
            <div className="mt-4">
              <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Uploading and parsing... {uploadProgress}%
              </p>
            </div>
          )}

          {!uploading && (
            <button
              onClick={handleConfirmUpload}
              className="mt-4 w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-2.5 rounded-lg transition-colors"
            >
              Upload & Analyze
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default UploadBox;