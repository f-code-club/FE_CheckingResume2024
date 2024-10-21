import React, { useMemo, useState, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import config from '@/config';
import EmailList from '@/components/email-list';
import { ResumeData } from './feedback-page';
import { base64_to_pdf_url } from '@/lib/utils';
import AssignDuty, { Judge, Candidate } from '@/components/assign-duty';

interface EmailData {
    id: number;
    subject: string;
    content: string;
    pdfPath: string;
    state: string;
    candidateEmail: string;
    judgeName: string | null;
    candidate_id: number;
}

interface AssignData {
    resumeId: number;
    judgeId: number;
}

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

export const AssignPage: React.FC = () => {
    const [selectedEmail, setSelectedEmail] = useState<EmailData | null>(null);
    const [selectedJudge, setSelectedJudge] = useState<Judge | null>(null);
    const [assignedCandidates, setAssignedCandidates] = useState<Candidate[]>([]);
    const queryClient = useQueryClient();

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

    const { isLoading: judgeLoading, isError: judgeError, data: judges } = useFetchJudges();

    const filteredEmails = useMemo(() => {
        return emailData?.filter((email) => email.judgeName === null) || [];
    }, [emailData]);

    const selectedResume = useMemo(() => {
        if (selectedEmail && resumeData) {
            return resumeData.find((resume) => resume.id === selectedEmail.id);
        }
        return null;
    }, [selectedEmail, resumeData]);

    const handleJudgeChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        const selectedJudgeId = parseInt(event.target.value, 10);
        const judge = judges?.find((j) => j.id === selectedJudgeId) || null;
        setSelectedJudge(judge);
    };

    const handleAssignJudge = useCallback(async (emailId: number, judgeId: number) => {
        const email = emailData?.find((email) => email.id === emailId);

        if (email) {
            const assignData: AssignData = {
                resumeId: emailId, // Change this line to use emailId instead of candidate_id
                judgeId: judgeId,
            };

            try {
                const response = await fetch(`http://localhost:3000/resume/assign`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(assignData),
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    console.error('Error assigning judge:', errorData);
                } else {
                    const judge = judges?.find(j => j.id === judgeId);
                    if (judge) {
                        const newCandidate: Candidate = {
                            id: emailId, // Change this line to use emailId
                            subject: email.subject,
                            state: 'pending',
                            email: email.candidateEmail
                        };
                        setAssignedCandidates(prev => [...prev, newCandidate]);
                    }

                    queryClient.setQueryData<EmailData[]>(['emails'], (oldData) =>
                        oldData ? oldData.filter(e => e.id !== emailId) : []
                    );
                }
            } catch (error) {
                console.error('Error in API call:', error);
            }
        }
    }, [emailData, judges, queryClient]);

    if (isLoading || judgeLoading) return <div>Loading data...</div>;
    if (isError || judgeError) return <div>Error: {error?.message || judgeError?.message}</div>;
    if (resumeIsLoading) return <div>Loading resumes...</div>;
    if (resumeIsError) return <div>Error loading resumes: {resumeError?.message}</div>;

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
                                onAssignJudge={handleAssignJudge}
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

                            {selectedJudge && (
                                <AssignDuty
                                    judge={selectedJudge}
                                    assignedCandidates={assignedCandidates.filter(c => c.id === selectedJudge.id)}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
