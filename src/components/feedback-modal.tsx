import { useEffect, useState } from "react";
import { Resume } from "./assign-duty";
import { XIcon } from "lucide-react";
import { ResumeViewer } from "./resume-viewer";
import { base64_to_pdf_url } from "@/lib/utils";
import config from '@/config';

interface FeedbackModalProps {
    selectedResume: Resume;
    onClose: () => void;
    isOpen: boolean;
}

const FeedbackModal: React.FC<FeedbackModalProps> = ({ selectedResume, onClose, isOpen }) => {
    const [isPending, setIsPending] = useState<boolean>(false);
    const [isError, setIsError] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [selectedResumeData, setSelectedResumeData] = useState<string | null>(null);

    const fetchResumeData = async () => {
        setIsPending(true);
        setIsError(false);
        setErrorMessage(null);

        try {
            const response = await fetch(`${config.api_url}/resume/${selectedResume.id}/pdf`, {
                credentials: 'include'
            });
            if (!response.ok) {
                throw new Error('Failed to fetch resume data');
            }
            const base64Data = await response.text();
            setSelectedResumeData(base64_to_pdf_url(base64Data));
        } catch (error) {
            setIsError(true);
            setErrorMessage(error.message);
            console.error('Error fetching resume data:', error);
        } finally {
            setIsPending(false);
        }
    };

    // Use useEffect to trigger fetchResumeData when the modal is opened
    useEffect(() => {
        if (isOpen) {
            fetchResumeData();
        }
    }, [isOpen]);

    return (
        isOpen && (
            <div className='absolute z-15 min-h-max w-[70%] bg-gray-200 top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] p-5 rounded shadow-md'>
                <h3 className="text-xl font-semibold mb-2">Feedback</h3>
                <button className="absolute top-2 right-2" onClick={onClose}>
                    <XIcon size={15} />
                </button>
                <div className="text-l flex flex-col gap-y-2">
                    <div dangerouslySetInnerHTML={{ __html: selectedResume.feedback }} />
                    <span className="text-right font-semibold">Score: {selectedResume.score || 0}</span>
                    <div className="w-full h-[500px] overflow-auto">
                        <ResumeViewer
                            isPending={isPending}
                            isError={isError}
                            data={selectedResumeData}
                            error={errorMessage}
                        />
                    </div>
                </div>
            </div>
        )
    );
}

export default FeedbackModal;
