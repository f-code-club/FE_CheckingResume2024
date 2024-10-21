import React, { useEffect } from 'react';
import { Viewer, Worker } from '@react-pdf-viewer/core';
import { defaultLayoutPlugin } from '@react-pdf-viewer/default-layout';
import { ScrollArea } from '@/components/ui/scroll-area';

import '@react-pdf-viewer/core/lib/styles/index.css';
import '@react-pdf-viewer/default-layout/lib/styles/index.css';
import { FileWarning } from 'lucide-react';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';
import { base64_to_pdf_url } from '@/lib/utils';

// ResumeViewer component for displaying the PDF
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
        <ScrollArea className="w-full h-full">
            {data && (
                <Worker workerUrl="https://unpkg.com/pdfjs-dist@3.4.120/build/pdf.worker.min.js">
                    <div className="w-full h-full">
                        <Viewer
                            fileUrl={base64_to_pdf_url(data)}
                            plugins={[defaultLayoutPluginInstance]}
                        />
                    </div>
                </Worker>
            )}
        </ScrollArea>
    );
};

// Interface for EmailContent props
interface EmailContentProps {
    content: string;
}

const EmailContent: React.FC<EmailContentProps> = ({ content }) => {
    return (
        <ScrollArea className="w-full p-4 bg-gray-50 rounded-lg shadow-md">
            <h3 className="text-xl font-semibold mb-2">Email Content</h3>
            <div className="prose prose-lg">
                {/* Render email content (HTML or text) */}
                <div dangerouslySetInnerHTML={{ __html: content }} />
            </div>
        </ScrollArea>
    );
};

// Interface for Email data
interface Email {
    id: number;
    subject: string;
    content: string;
    pdfPath: string;
    state: string;
    candidateEmail: string;
    judgeName: string | null;
}

// Props for the EmailWithResumeViewer component
interface EmailWithResumeViewerProps {
    emailContent: string;
    resumeData: string | null; // Base64 string for the PDF data
    isPending: boolean; // For loading state of the PDF viewer
    isError: boolean; // For error state of the PDF viewer
    error: Error | null; // Error object for the PDF viewer
}

export const EmailWithResumeViewer: React.FC<EmailWithResumeViewerProps> = ({
    emailContent,
    resumeData,
    isPending,
    isError,
    error,
}) => {
    console.log(emailContent)
    return (
        <div className="flex flex-col space-y-6">
            {/* Resume Viewer */}
            <div className="w-full h-[500px] overflow-auto">
                <ResumeViewer
                    isPending={isPending}
                    isError={isError}
                    data={resumeData}
                    error={error}
                />
            </div>

            {/* Email Content */}
            <EmailContent content={emailContent} />
        </div>
    );
};
