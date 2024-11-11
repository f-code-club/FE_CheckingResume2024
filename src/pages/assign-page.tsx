import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import config from '@/config';
import EmailList from '@/components/email-list';
import AssignDuty, { Judge, Resume } from '@/components/assign-duty';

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
    resumeId: number;
    judgeId: number;
}

const useFetchJudges = () => {
    return useQuery<Judge[], Error>({
        queryKey: ['judges'],
        queryFn: async () => {
            const response = await fetch(`${config.api_url}/judge`, {
                credentials: 'include'
            });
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
    const [assignedCandidates, setAssignedCandidates] = useState<Resume[]>([]);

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

    useEffect(() => {
        if (emailData) {
            setEmails(emailData);
        }
    }, [emailData]);

    const filteredEmails = useMemo(() => {
        return emails.filter((email) => email.judgeName === null); // Only show emails without assigned judges
    }, [emails]);

    const handleAssignJudge = useCallback(async (emailId: number, judgeId: number) => {
        const email = emails.find((email) => email.id === emailId);
        
        if (email) {
            const assignData: AssignData = {
                resumeId: email.id, // Assuming this is the correct property for resumeId
                judgeId: judgeId,
            };

            try {
                const response = await fetch(`${config.api_url}/resume/assign`, {
                    credentials: 'include',
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(assignData),
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    console.error('Error assigning judge:', errorData);
                } else {
                    // Update the emails state to remove assigned candidates
                    setEmails((prevEmails) =>
                        prevEmails.filter((email) => email.candidate_id !== email.candidate_id)
                    );

                    const newCandidate: Resume = {
                        id: emailId,
                        subject: email.subject,
                        state: 'pending',
                        email: email.candidateEmail,
                    };
                    setAssignedCandidates((prev) => [...prev, newCandidate]);
                    
                }
            } catch (error) {
                console.error('Error in API call:', error);
            }
        }
    }, [emails]);

    // Handling Loading & Error States
    if (isLoading || judgeLoading) return <div>Loading data...</div>;
    if (isError || judgeError) return <div>Error: {error?.message || judgeError?.message}</div>;

    return (
        <div className="flex h-screen bg-gray-100">
            <div className="flex-grow overflow-hidden">
                <div className="h-full flex flex-col">
                    <header className="h-1/6 bg-white shadow-sm p-4 flex justify-between items-center">
                        <h1 className="text-2xl font-bold text-gray-800">Resumé Review System</h1>
                    </header>

                    <div className="flex justify-between items-center w-full h-5/6">
                        <div className="w-1/2 h-full overflow-y-auto">
                            {filteredEmails ? (<EmailList
                                initialEmails={filteredEmails}
                                onSelectEmail={setSelectedEmail}
                                selectedEmailId={selectedEmail?.id || null}
                                onAssignJudge={handleAssignJudge}
                            />) : (<div className='text-center py-[50%] text-xl  text-gray-400'>
                                <h1>No Résumé Received</h1>
                            </div>)}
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
                                    onChange={(e) => {
                                        const judgeId = parseInt(e.target.value);
                                        const judge = judges?.find(j => j.id === judgeId) || null;
                                        setSelectedJudge(judge);
                                    }}
                                >
                                    <option value="" disabled>Choose here</option>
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
                                    assignedCandidates={assignedCandidates}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

