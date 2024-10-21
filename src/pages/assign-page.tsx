
import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import config from '@/config';
import EmailList from '@/components/email-list';
import { ResumeData } from './feedback-page';
import { base64_to_pdf_url } from '@/lib/utils';
import AssignDuty, { Judge } from '@/components/assign-duty';

interface EmailData {
    id: number;
    subject: string;
    content: string;
    pdfPath: string;
    state: string;
    candidateEmail: string;
    judgeName: string | null;
}

// Custom hook to fetch judges
const useFetchJudges = () => {
    return useQuery<Judge[], Error>({
        queryKey: ['judges'],
        queryFn: async () => {
            const response = await fetch('http://localhost:3000/judge');
            if (!response.ok) {
                throw new Error('Failed to fetch judges');
            }
            return response.json();
        },
        staleTime: Infinity,
    });
};

// Main component
export const AssignPage: React.FC = () => {
    const [selectedEmail, setSelectedEmail] = useState<EmailData | null>(null); // Track selected email
    const [selectedJudge, setSelectedJudge] = useState<Judge | null>(null); // Track selected judge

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

    // Fetch judges using custom hook
    const { isLoading: judgeLoading, isError: judgeError, data: judges } = useFetchJudges();

    // Filter emails where judgeName is null
    const filteredEmails = useMemo(() => {
        return emailData?.filter((email) => email.judgeName === null) || [];
    }, [emailData]);

    // Filter resume by selected email's ID
    const selectedResume = useMemo(() => {
        if (selectedEmail && resumeData) {
            return resumeData.find((resume) => resume.id === selectedEmail.id); // Match by email ID
        }
        return null;
    }, [selectedEmail, resumeData]);

    // Handle judge selection
    const handleJudgeChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        const selectedJudgeId = parseInt(event.target.value, 10);
        const judge = judges?.find((j) => j.id === selectedJudgeId) || null;
        setSelectedJudge(judge); // Update the selected judge
    };

    // Handling Loading & Error States
    if (isLoading || judgeLoading) return <div>Loading data...</div>;
    if (isError || judgeError) return <div>Error: {error?.message || judgeError?.message}</div>;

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
                                initialEmails={filteredEmails}
                                onSelectEmail={setSelectedEmail}
                                selectedEmailId={selectedEmail?.id || null}
                                selectedResumeData={selectedResume ? base64_to_pdf_url(selectedResume.data) : null}
                                isPending={resumeIsLoading}
                                isError={resumeIsError}
                                error={resumeError}
                            />
                        </div>

                        <div className="w-1/2 h-full overflow-y-auto p-4">
                            <div className="mb-4">
                                <label htmlFor="judgeSelect" className="block text-lg font-semibold mb-2">
                                    Select a Judge:
                                </label>
                                <select
                                    id="judgeSelect"
                                    className="border p-2 rounded w-full"
                                    value={selectedJudge?.id || ''}
                                    onChange={handleJudgeChange}
                                >
                                    <option value="" disabled>
                                        Choose here
                                    </option>
                                    {judges?.map((judge) => (
                                        <option key={judge.id} value={judge.id}>
                                            {judge.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {selectedJudge && <AssignDuty judge={selectedJudge} />}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

