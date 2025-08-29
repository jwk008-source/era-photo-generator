import React, { useState, useCallback, useMemo } from 'react';
import type { Decade } from './types';
import { DECADES } from './constants';
import { transformImage } from './services/geminiService';

// --- Types ---
type TransformState = {
  status: 'loading' | 'success' | 'error';
  url?: string;
  error?: string;
};

// --- Helper Functions & Components ---

const formatDecadeDisplay = (decade: Decade): string => {
  if (decade === '2000s' || decade === '2030s') {
    return decade;
  }
  return `19${decade}`;
};

const fileToBase64 = (file: File): Promise<{ data: string; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const [header, data] = result.split(',');
      const mimeType = header.match(/:(.*?);/)?.[1] || file.type;
      resolve({ data, mimeType });
    };
    reader.onerror = error => reject(error);
  });
};

const UploadIcon: React.FC = () => (
  <svg className="w-12 h-12 mb-4 text-gray-400" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 16">
    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2" />
  </svg>
);

const DownloadIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
    </svg>
);


const CardLoader: React.FC = () => (
  <div className="absolute inset-0 bg-slate-800 bg-opacity-60 flex flex-col justify-center items-center rounded-2xl z-20 backdrop-blur-sm">
    <div className="w-12 h-12 border-4 border-dashed rounded-full animate-spin border-indigo-400"></div>
  </div>
);

interface FileUploadProps {
  onImageUpload: (file: File) => void;
}
const FileUpload: React.FC<FileUploadProps> = React.memo(({ onImageUpload }) => {
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onImageUpload(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.classList.remove('border-indigo-400');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onImageUpload(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => e.preventDefault();
  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => e.currentTarget.classList.add('border-indigo-400');
  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => e.currentTarget.classList.remove('border-indigo-400');

  return (
    <div
      className="w-full max-w-2xl p-8 bg-slate-800 rounded-2xl shadow-xl cursor-pointer border-2 border-dashed border-slate-600 hover:border-indigo-500 transition-all duration-300"
      onClick={() => inputRef.current?.click()}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragEnter={handleDragEnter} onDragLeave={handleDragLeave}
    >
      <div className="flex flex-col items-center justify-center pt-5 pb-6">
        <UploadIcon />
        <p className="mb-2 text-sm text-gray-400"><span className="font-semibold text-indigo-400">클릭하여 업로드</span>하거나 파일을 끌어다 놓으세요</p>
        <p className="text-xs text-gray-500">PNG, JPG, 또는 WEBP (최대 10MB)</p>
      </div>
      <input ref={inputRef} type="file" className="hidden" accept="image/png, image/jpeg, image/webp" onChange={handleFileChange} />
    </div>
  );
});

const ImageResultCard: React.FC<{ decade: Decade; state: TransformState }> = React.memo(({ decade, state }) => {
    const title = formatDecadeDisplay(decade);

    return (
        <div className="flex flex-col items-center w-full">
            <h2 className="text-2xl font-bold mb-4 text-slate-300">{title}</h2>
            <div className="w-full aspect-square bg-slate-800 rounded-2xl shadow-2xl flex items-center justify-center relative overflow-hidden">
                {state.status === 'loading' && <CardLoader />}
                {state.status === 'success' && state.url && (
                    <img src={state.url} alt={`Transformed to ${title}`} className="w-full h-full object-contain" />
                )}
                {state.status === 'error' && (
                    <div className="p-4 text-center">
                        <p className="text-red-400 font-semibold">변환 실패</p>
                        <p className="text-xs text-slate-400 mt-2 truncate" title={state.error}>{state.error}</p>
                    </div>
                )}
            </div>
            {state.status === 'success' && state.url && (
                <a
                    href={state.url}
                    download={`나의-시대별-사진-${decade}.png`}
                    className="mt-6 px-6 py-2 bg-green-600 text-white font-semibold rounded-full hover:bg-green-500 transition-all duration-300 shadow-lg flex items-center gap-2"
                >
                    <DownloadIcon />
                    다운로드
                </a>
            )}
        </div>
    );
});


// --- Main App Component ---

export default function App() {
  const [originalImage, setOriginalImage] = useState<{ file: File; url: string } | null>(null);
  const [transformedImages, setTransformedImages] = useState<Record<Decade, TransformState> | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const handleImageUpload = useCallback(async (file: File) => {
    if (file.size > 10 * 1024 * 1024) { // 10MB limit
        setGlobalError("파일 크기가 10MB를 초과합니다. 더 작은 이미지를 업로드해주세요.");
        return;
    }

    setOriginalImage({ file, url: URL.createObjectURL(file) });
    setTransformedImages(null);
    setGlobalError(null);

    const initialStates = DECADES.reduce((acc, decade) => {
        acc[decade] = { status: 'loading' };
        return acc;
    }, {} as Record<Decade, TransformState>);
    setTransformedImages(initialStates);

    try {
        const { data: base64Data, mimeType } = await fileToBase64(file);

        DECADES.forEach(async (decade) => {
            try {
                const resultUrl = await transformImage(base64Data, mimeType, decade);
                setTransformedImages(prev => prev ? {
                    ...prev,
                    [decade]: { status: 'success', url: resultUrl }
                } : null);
            } catch (err: unknown) {
                const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
                setTransformedImages(prev => prev ? {
                    ...prev,
                    [decade]: { status: 'error', error: errorMessage }
                } : null);
            }
        });
    } catch (err: unknown) {
        setGlobalError(err instanceof Error ? err.message : "업로드된 파일을 읽는데 실패했습니다.");
        setTransformedImages(null);
    }
  }, []);

  const handleReset = useCallback(() => {
    if (originalImage) {
        URL.revokeObjectURL(originalImage.url);
    }
    setOriginalImage(null);
    setTransformedImages(null);
    setGlobalError(null);
  }, [originalImage]);

  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans p-4 md:p-8 flex flex-col items-center">
      <header className="text-center mb-10">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight bg-gradient-to-r from-purple-400 to-indigo-500 text-transparent bg-clip-text">
          나의 시대별 사진
        </h1>
        <p className="mt-2 text-sm text-slate-500">Made by Jongwoo Kim</p>
        <p className="mt-3 text-lg text-slate-400 max-w-2xl mx-auto">사진을 업로드하여 시간 여행을 떠나고, 새롭게 태어난 당신의 모습을 확인해보세요!</p>
      </header>

      <main className="w-full max-w-7xl">
        {!originalImage ? (
            <div className="flex flex-col items-center">
                <FileUpload onImageUpload={handleImageUpload} />
                {globalError && <div className="mt-4 p-4 bg-red-900 border border-red-700 text-red-200 rounded-lg text-center">{globalError}</div>}
            </div>
        ) : (
          <div className="w-full flex flex-col items-center gap-12">
            <div className="flex flex-col items-center w-full max-w-md">
                 <h2 className="text-2xl font-bold mb-4 text-slate-300">원본</h2>
                 <img src={originalImage.url} alt="Original upload" className="w-full h-auto object-contain rounded-2xl shadow-2xl bg-slate-800" />
            </div>

            {globalError && <div className="my-4 p-4 bg-red-900 border border-red-700 text-red-200 rounded-lg text-center">{globalError}</div>}
            
            {transformedImages && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 w-full">
                    {DECADES.map(decade => (
                        <ImageResultCard
                          key={decade}
                          decade={decade}
                          state={transformedImages[decade]}
                        />
                    ))}
                </div>
            )}
            
            <button onClick={handleReset} className="mt-8 text-slate-400 hover:text-white transition-colors underline">
                새 이미지로 시작하기
            </button>
          </div>
        )}
      </main>
    </div>
  );
}