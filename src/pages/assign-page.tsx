import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import config from '@/config';
import EmailList from '@/components/email-list'; // Import the EmailList component
import { ResumeViewer } from '@/components/resume-viewer';
import { ResumeData } from './feedback-page';
import { base64_to_pdf_url } from '@/lib/utils';

// Define the interface for email data
interface EmailData {
    id: number;
    subject: string;
    content: string;
    pdfPath: string;
    state: string;
    candidateEmail: string;
    judgeName: string | null;
}

// Define the main component
export const AssignPage: React.FC = () => {
    const [selectedEmail, setSelectedEmail] = useState<EmailData | null>(null); // Track selected email

    // Fetch email data from the API
    const { isLoading, isError, data: emailData, error } = useQuery<EmailData[], Error>({
        queryKey: ['emails'],
        queryFn: async () => {
            const response = await fetch(`${config.api_url}/resume/get-all`, {
                credentials: 'include',
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message);
            }
            return response.json();
        },
        staleTime: Infinity,
    });


    // Fetch all resumes
    const { isLoading: resumeIsLoading, isError: resumeIsError, data: resumeData, error: resumeError } = useQuery<ResumeData[], Error>({
        queryKey: ['all_resumes'],
        queryFn: async () => {
            const response = await fetch(`${config.api_url}/resume`, {
                credentials: 'include',
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message);
            }
            return response.json();
        },
        staleTime: Infinity,
    });

    // Filter emails where judgeName is null
    const filteredEmails = useMemo(() => {
        return emailData?.filter(email => email.judgeName === null) || [];
    }, [emailData]);
    console.log(filteredEmails)

    // Filter resume by selected email's ID
    const selectedResume = useMemo(() => {
        if (selectedEmail && resumeData) {
            console.log(selectedEmail.id);
            return resumeData.find(resume => resume.id === selectedEmail.id); // Match by email ID
        }
        return null;
    }, [selectedEmail, resumeData]);

    if (isLoading) return <div>Loading emails...</div>;
    if (isError) return <div>Error: {error?.message}</div>;

    return (
        <div className="flex h-screen bg-gray-100">
            <div className="flex-grow overflow-hidden">
                <div className="h-full flex flex-col">
                    <header className="h-1/6 bg-white shadow-sm p-4 flex justify-between items-center">
                        <h1 className="text-2xl font-bold text-gray-800">
                            Resumé Review System
                        </h1>
                    </header>

                    <div className="flex justify-between items-center w-full h-5/6">
                        <div className="w-1/2 h-full overflow-y-auto">
                            <EmailList
                                initialEmails={filteredEmails} // Pass filtered emails to EmailList
                                onSelectEmail={setSelectedEmail}
                                selectedEmailId={selectedEmail?.id || null}
                                selectedResumeData={selectedResume ? base64_to_pdf_url(selectedResume.data) : null}
                                isPending={resumeIsLoading}
                                isError={resumeIsError}
                                error={resumeError}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

