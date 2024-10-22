
import config from '@/config';
import React, { useEffect, useState } from 'react';

export interface Candidate {
    id: number;
    subject: string;
    state: string;
    email: string;
}

export interface Judge {
    id: number;
    name: string;
}

interface AssignDutyProps {
    judge: Judge; // Judge to whom the candidates are assigned
    assignedCandidates: Candidate[]; // Track assigned candidates
}

const getStatusClass = (state: string) => {
    switch (state.toLowerCase()) {
    case 'pending':
        return 'text-yellow-600 bg-yellow-100 px-2 py-1 rounded';
    case 'completed':
        return 'text-green-600 bg-green-100 px-2 py-1 rounded';
    case 'in-progress':
        return 'text-blue-600 bg-blue-100 px-2 py-1 rounded';
    case 'rejected':
        return 'text-red-600 bg-red-100 px-2 py-1 rounded';
    default:
        return 'text-gray-600 bg-gray-100 px-2 py-1 rounded';
    }
};

const AssignDuty: React.FC<AssignDutyProps> = ({ judge, assignedCandidates }) => {
    const [candidates, setCandidates] = useState<Candidate[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    // Fetch the list of candidates for the judge from the API
    useEffect(() => {
        const fetchCandidates = async () => {
            setLoading(true);
            try {
                const response = await fetch(`${config.api_url}/judge/${judge.id}`, {
                    credentials: 'include'
                });
                const data = await response.json();
                setCandidates(data); // Fetch initial candidates for the specified judge
            } catch (error) {
                console.error('Error fetching candidates:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchCandidates();
    }, [judge.id]);

    // Effect to update the candidates based on assignedCandidates
    useEffect(() => {
        // Filter out candidates that are now assigned
        setCandidates((prevCandidates) => {
            return prevCandidates.filter(candidate =>
                !assignedCandidates.some(assigned => assigned.id === candidate.id)
            );
        });
    }, [assignedCandidates]);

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
                                <td className="py-2 px-4">
                                    <span className={getStatusClass(candidate.state)}>
                                        {candidate.state}
                                    </span>
                                </td>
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

