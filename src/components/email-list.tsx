import React, { useEffect, useState } from 'react';
import { EmailWithResumeViewer } from './resume-viewer';
import { base64_to_pdf_url } from '@/lib/utils';
import { ChevronDown, ChevronUp, User } from 'lucide-react';
import { ResumeData } from '@/pages/feedback-page';

interface Email {
    id: number;
    candidate_id: number;
    subject: string;
    content: string;
    pdfPath: string;
    state: string;
    candidateEmail: string;
    judgeName: string | null;
}

interface Judge {
    id: number;
    name: string;
}

interface EmailListProps {
    initialEmails: Email[];
    onSelectEmail: (email: Email) => void;
    selectedEmailId: number | null;
    onAssignJudge: (emailId: number, judgeId: number) => Promise<void>;
}

const JudgeSelector: React.FC<{
    email: Email;
    judges: Judge[];
    onAssign: (emailId: number, judgeId: number) => void;
}> = ({ email, judges, onAssign }) => {
    if (email.judgeName) {
        return (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-200 text-green-800">
                <User className="w-4 h-4 mr-1" />
                {email.judgeName}
            </span>
        );
    }

    return (
        <select
            className="form-select block w-full pl-3 pr-10 py-2 text-sm border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-300 rounded-md bg-white text-gray-800"
            value=""
            onChange={(e) => {
                const judgeId = parseInt(e.target.value, 10);
                onAssign(email.id, judgeId);
            }}
        >
            <option value="">Select Judge</option>
            {judges.map((judge) => (
                <option key={judge.id} value={judge.id}>
                    {judge.name}
                </option>
            ))}
        </select>
    );
};

const EmailItem: React.FC<{
    email: Email;
    isSelected: boolean;
    isOpen: boolean;
    judges: Judge[];
    onSelect: () => void;
    onAssign: (emailId: number, judgeId: number) => void;
}> = ({ email, isSelected, isOpen, judges, onSelect, onAssign }) => (
    <div className={`border-b border-gray-300 ${isSelected ? 'bg-blue-100' : 'bg-white hover:bg-blue-50'}`}>
        <div
            className="flex items-center justify-between p-4 cursor-pointer transition-colors duration-150"
            onClick={onSelect}
        >
            <div className="flex-grow">
                <h3 className="text-lg font-semibold text-gray-800 mb-1">{email.subject}</h3>
                <p className="text-sm text-gray-600">{email.candidateEmail}</p>
            </div>
            <div className="flex items-center space-x-4">
                <JudgeSelector email={email} judges={judges} onAssign={onAssign} />
                {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-gray-600" />
                ) : (
                    <ChevronDown className="w-5 h-5 text-gray-600" />
                )}
            </div>
        </div>
    </div>
);

const EmailList: React.FC<EmailListProps> = ({
    initialEmails = [],
    onSelectEmail,
    selectedEmailId,
    onAssignJudge
}) => {
    const [emails, setEmails] = useState<Email[]>(initialEmails);
    const [judges, setJudges] = useState<Judge[]>([]);
    const [viewerOpenMap, setViewerOpenMap] = useState<{ [key: number]: boolean }>({});
    const [selectedResume, setSelectedResume] = useState<string | null>(null);
    const [isPending, setIsPending] = useState<boolean>(false);
    const [isError, setIsError] = useState<boolean>(false);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        const fetchJudges = async () => {
            try {
                const response = await fetch('http://localhost:3000/judge/');
                const data = await response.json();
                setJudges(data);
            } catch (error) {
                console.error('Error fetching judges:', error);
            }
        };
        fetchJudges();
    }, []);

    useEffect(() => {
        const fetchResumeData = async (emailId: number) => {
            if (!emailId) return; // Prevent fetching if no emailId is provided
            setIsPending(true); // Set loading state
            setIsError(false); // Reset error state
            setError(null); // Reset error message

            try {
                const response = await fetch(`http://localhost:3000/resume/${emailId}/pdf`);
                if (!response.ok) {
                    throw new Error('Failed to fetch resume data');
                }
                const base64Data = await response.text(); // Expecting base64 string as text
                setSelectedResume(base64_to_pdf_url(base64Data)); // Store the fetched resume data
            } catch (error) {
                console.error('Error fetching resume data:', error);
                setIsError(true); // Set error state
                setError(error); // Set the error
                setSelectedResume(null); // Reset on error
            } finally {
                setIsPending(false); // Reset loading state
            }
        };

        if (selectedEmailId) {
            fetchResumeData(selectedEmailId);
        }
    }, [selectedEmailId]); // Fetch resume when selectedEmailId changes

    const handleAssignJudge = async (emailId: number, judgeId: number) => {
        await onAssignJudge(emailId, judgeId);
        setEmails(prevEmails => prevEmails.filter(email => email.id !== emailId));
    };

    const handleToggleViewer = (emailId: number) => {
        setViewerOpenMap((prev) => ({
            ...prev,
            [emailId]: !prev[emailId],
        }));
    };

    return (
        <div className="bg-gray-50 shadow-lg rounded-lg overflow-hidden border border-gray-300">
            <div className="overflow-y-auto max-h-[calc(100vh-200px)]">
                {emails.map((email) => (
                    <React.Fragment key={email.id}>
                        <EmailItem
                            email={email}
                            isSelected={selectedEmailId === email.id}
                            isOpen={viewerOpenMap[email.id]}
                            judges={judges}
                            onSelect={() => {
                                onSelectEmail(email);
                                handleToggleViewer(email.id);
                            }}
                            onAssign={handleAssignJudge}
                        />
                        {selectedEmailId === email.id && viewerOpenMap[email.id] && (
                            <div className="p-6 bg-gray-100 border-t border-gray-300 shadow-sm">
                                <EmailWithResumeViewer
                                    emailContent={email.content}
                                    resumeData={selectedResume}
                                    isPending={isPending} // Pass the loading state
                                    isError={isError} // Pass the error state
                                    error={error} // Pass the error object
                                    onClose={() => handleToggleViewer(email.id)}
                                />
                            </div>
                        )}
                    </React.Fragment>
                ))}
            </div>
        </div>
    );
};

export default EmailList;

