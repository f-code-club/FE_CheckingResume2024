import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import config from '@/config';
import EmailList from '@/components/email-list';
import AssignDuty, { Judge, Candidate } from '@/components/assign-duty';

interface EmailData {
    id: number;
    subject: string;
    content: string;
    pdfPath: string;
    state: string;
    candidateEmail: string;
    judgeName: string | null;
}

interface AssignData {
    resumeId: number; // Use the candidate ID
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
    const [emails, setEmails] = useState<EmailData[]>([]);
    const [selectedEmail, setSelectedEmail] = useState<EmailData | null>(null);
    const [selectedJudge, setSelectedJudge] = useState<Judge | null>(null);
    const [assignedCandidates, setAssignedCandidates] = useState<Candidate[]>([]);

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

    const { isLoading: judgeLoading, isError: judgeError, data: judges } = useFetchJudges();

    // Set the emails from emailData when it changes
    useEffect(() => {
        if (emailData) {
            setEmails(emailData);
        }
    }, [emailData]);

    // This will be used to filter the emails that have no assigned judge
    const filteredEmails = useMemo(() => {
        return emails.filter((email) => email.judgeName === null);
    }, [emails]);

    const handleAssignJudge = useCallback(async (emailId: number, judgeId: number) => {
        const email = filteredEmails.find((email) => email.id === emailId);

        if (email) {
            const assignData: AssignData = {
                resumeId: email.id, // Use candidate_id for resumeId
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
                    // Filter out emails that have the same candidate_id
                    setEmails((prevEmails) =>
                        prevEmails.filter((email) => email.id !== email.id)
                    );

                    // Optionally update assignedCandidates if needed
                    const newCandidate: Candidate = {
                        id: emailId,
                        subject: email.subject,
                        state: 'pending',
                        email: email.candidateEmail,
                    };
                    setAssignedCandidates(prev => [...prev, newCandidate]);
                }
            } catch (error) {
                console.error('Error in API call:', error);
            }
        }
    }, [filteredEmails]);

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
                                initialEmails={filteredEmails} // Pass the filtered emails
                                onSelectEmail={setSelectedEmail}
                                selectedEmailId={selectedEmail?.id || null}
                                onAssignJudge={handleAssignJudge} // Pass down the assign function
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
                                    onChange={(e) => setSelectedJudge(judges?.find(j => j.id === parseInt(e.target.value)))}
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
                                    assignedCandidates={assignedCandidates} // Pass down assigned candidates
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

