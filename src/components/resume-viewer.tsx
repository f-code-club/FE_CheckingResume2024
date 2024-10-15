import React, { useEffect } from 'react';
import { Viewer, Worker } from '@react-pdf-viewer/core';
import { defaultLayoutPlugin } from '@react-pdf-viewer/default-layout';
import { ScrollArea } from '@/components/ui/scroll-area';

import '@react-pdf-viewer/core/lib/styles/index.css';
import '@react-pdf-viewer/default-layout/lib/styles/index.css';
import { FileWarning } from 'lucide-react';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';

interface ResumeViewerProps {
    isPending: boolean;
    isError: boolean;
    data: string | null;
    error: Error | null;
}

const renderError = (error: string) => (
    <div className="flex flex-col items-center justify-center h-full bg-gray-100 dark:bg-gray-800 transition-colors duration-300">
        <FileWarning className="w-16 h-16 text-red-500 mb-4" />
        <p className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-4">
            {error}
        </p>
        <Button onClick={() => window.location.reload()} variant="outline">
            Retry
        </Button>
    </div>
);

const renderLoader = () => (
    <div className="flex flex-col items-center justify-center h-full bg-gray-100 dark:bg-gray-800 transition-colors duration-300">
        <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-lg font-semibold text-gray-700 dark:text-gray-300">
            Loading PDF...
        </p>
    </div>
);

export const ResumeViewer: React.FC<ResumeViewerProps> = ({
    isPending,
    isError,
    data,
    error,
}) => {
    const defaultLayoutPluginInstance = defaultLayoutPlugin();
    const { toast } = useToast();

    useEffect(() => {
        if (isError && error) {
            toast({
                title: 'Failed to get pdf',
                description: error.message,
                variant: 'destructive',
            });
        }
    }, [isError, error, toast]);

    if (isPending) {
        return renderLoader();
    }

    if (isError) {
        return renderError(error!.toString());
    }

    return (
        <ScrollArea className="w- h-full">
            {data && (
                <Worker workerUrl="https://unpkg.com/pdfjs-dist@3.4.120/build/pdf.worker.min.js">
                    <div className="w-full h-full">
                        <Viewer
                            fileUrl={data}
                            plugins={[defaultLayoutPluginInstance]}
                        />
                    </div>
                </Worker>
            )}
        </ScrollArea>
    );
};
