import React, { useState, useEffect } from 'react';
import { EmailWithResumeViewer } from './resume-viewer'; // Import the EmailWithResumeViewer component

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

// Interface for Judge data
interface Judge {
    id: number;
    name: string;
}

// Interface for AssignData
interface AssignData {
    resumeId: number;
    judgeId: number;
}

// Props for the EmailList component
interface EmailListProps {
    initialEmails: Email[]; // List of emails to display
    onSelectEmail: (email: Email) => void; // Function to handle email selection
    selectedEmailId: number | null; // ID of the selected email
}

const EmailList: React.FC<EmailListProps> = ({
    initialEmails = [], // Default to an empty array if initialEmails is undefined
    onSelectEmail,
    selectedEmailId,
}) => {
    const [emails, setEmails] = useState<Email[]>(initialEmails); // Store the email list
    const [judges, setJudges] = useState<Judge[]>([]); // List of available judges
    const [selectedJudge, setSelectedJudge] = useState<{ [key: number]: number }>({}); // Tracks selected judge for each email
    const [base64Map, setBase64Map] = useState<{ [key: number]: string }>({}); // Tracks base64 data for each email
    const [loadingResumeMap, setLoadingResumeMap] = useState<{ [key: number]: boolean }>({}); // Tracks loading state for each email
    const [viewerOpenMap, setViewerOpenMap] = useState<{ [key: number]: boolean }>({}); // Tracks the visibility of ResumeViewer for each email

    // Fetch the list of judges from the API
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

    // Fetch the base64 PDF data for a specific email
    const fetchBase64Data = async (emailId: number) => {
        setLoadingResumeMap((prev) => ({ ...prev, [emailId]: true }));
        try {
            const response = await fetch(`http://localhost:3000/resume/${emailId}/pdf`);
            const base64Data = await response.text(); // Expecting the response to be plain text (base64 string)

            setBase64Map((prev) => ({ ...prev, [emailId]: base64Data })); // Store base64 data in state
            console.log(emails)
        } catch (error) {
            console.error('Error fetching resume base64 data:', error);
        } finally {
            setLoadingResumeMap((prev) => ({ ...prev, [emailId]: false }));
            setViewerOpenMap((prev) => ({ ...prev, [emailId]: true })); // Automatically open the viewer once data is fetched
        }
    };

    // Handle judge assignment
    const handleAssignJudge = async (emailId: number, judgeId: number) => {
        setSelectedJudge((prevState) => ({
            ...prevState,
            [emailId]: judgeId,
        }));

        const assignData: AssignData = {
            resumeId: emailId,
            judgeId: judgeId,
        };

        try {
            const response = await fetch(`http://localhost:3000/resume/assign`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(assignData),
            });

            if (!response.ok) {
                console.error('Error assigning judge:', response.statusText);
            } else {
                setEmails((prevEmails) => prevEmails.filter((email) => email.id !== emailId));
            }
        } catch (error) {
            console.error('Error in API call:', error);
        }
    };

    // Handle closing the ResumeViewer
    const handleCloseViewer = (emailId: number) => {
        setViewerOpenMap((prev) => ({ ...prev, [emailId]: false }));
    };

    return (
        <div className="h-full bg-white shadow-md rounded-lg overflow-hidden">
            <div className="overflow-y-auto h-full"> {/* Make table scrollable */}
                <table className="w-full">
                    <thead>
                        <tr className="bg-gray-100">
                            <th className="py-2 px-4 text-left">Email Headers</th>
                            <th className="py-2 px-4 text-left">Assign Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {emails.map((email) => (
                            <React.Fragment key={email.id}>
                                <tr
                                    className={`border-b hover:bg-gray-50 cursor-pointer ${selectedEmailId === email.id ? 'bg-blue-100' : ''}`}
                                    onClick={() => {
                                        onSelectEmail(email);
                                        if (!base64Map[email.id]) {
                                            fetchBase64Data(email.id); // Fetch the resume data only if it's not already fetched
                                        } else {
                                            setViewerOpenMap((prev) => ({ ...prev, [email.id]: true })); // Open viewer if data is already fetched
                                        }
                                    }}
                                >
                                    <td className="w-3/4 py-2 px-4">{email.subject}</td>
                                    <td className="w-1/4 py-2 px-4">
                                        {email.judgeName ? (
                                            <span className="text-green-500">{email.judgeName}</span>
                                        ) : (
                                            <select
                                                className="border p-1 rounded"
                                                value={selectedJudge[email.id] || ''}
                                                onChange={(e) => {
                                                    const judgeId = parseInt(e.target.value, 10);
                                                    handleAssignJudge(email.id, judgeId); // Handle judge assignment
                                                }}
                                            >
                                                <option value="">Select Judge</option>
                                                {judges.map((judge) => (
                                                    <option key={judge.id} value={judge.id}>
                                                        {judge.name}
                                                    </option>
                                                ))}
                                            </select>
                                        )}
                                    </td>
                                </tr>

                                {/* Conditionally render EmailWithResumeViewer below the selected email */}
                                {selectedEmailId === email.id && base64Map[email.id] && viewerOpenMap[email.id] && (
                                    <tr>
                                        <td colSpan={2}>
                                            <EmailWithResumeViewer
                                                emailContent={email.content}
                                                resumeData={base64Map[email.id]}
                                                isPending={loadingResumeMap[email.id]}
                                                isError={false}
                                                onClose={() => handleCloseViewer(email.id)}
                                            />
                                        </td>
                                    </tr>
                                )}
                            </React.Fragment>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default EmailList;

