import React, { useState, useEffect } from 'react';

// Interface for Candidate data
interface Candidate {
    id: number;
    subject: string;
    state: string;
    email: string;
}

// Interface for Judge data
export interface Judge {
    id: number;
    name: string;
}

// Interface for the JudgeCandidateList component props
interface AssignDutyProps {
    judge: Judge; // The judge for whom candidates are being listed
}

const AssignDuty: React.FC<AssignDutyProps> = ({ judge }) => {
    const [candidates, setCandidates] = useState<Candidate[]>([]); // Store the list of candidates
    const [loading, setLoading] = useState<boolean>(true); // Track loading state

    // Fetch the list of candidates for the judge from the API
    useEffect(() => {
        const fetchCandidates = async () => {
            try {
                const response = await fetch(`http://localhost:3000/judge/${judge.id}`);
                const data = await response.json();
                setCandidates(data);
            } catch (error) {
                console.error('Error fetching candidates:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchCandidates();
    }, [judge.id]);

    if (loading) return <div>Loading candidates for {judge.name}...</div>;

    return (
        <div className="p-4 border rounded-md shadow-md bg-white mb-4">
            <h2 className="text-xl font-semibold mb-2">Judge: {judge.name}</h2>
            {candidates.length === 0 ? (
                <p>No candidates assigned to this judge.</p>
            ) : (
                <table className="w-full table-auto">
                    <thead>
                        <tr className="bg-gray-100">
                            <th className="py-2 px-4 text-left">Email Subject</th>
                            <th className="py-2 px-4 text-left">Status</th>
                            <th className="py-2 px-4 text-left">Email</th>
                        </tr>
                    </thead>
                    <tbody>
                        {candidates.map((candidate) => (
                            <tr key={candidate.id} className="border-b">
                                <td className="py-2 px-4">{candidate.subject}</td>
                                <td className="py-2 px-4">{candidate.state}</td>
                                <td className="py-2 px-4">{candidate.email}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default AssignDuty;
