import { Resume } from "./assign-duty";
import { XIcon } from "lucide-react";

interface FeedbackModalProps {
    selectedResume: Resume;
    onClose: () => void;
    isOpen: boolean;
}

const FeedbackModal: React.FC<FeedbackModalProps> = ({ selectedResume, onClose, isOpen }) => {
    console.log(selectedResume);

    return (
        isOpen && (
            <div className='absolute z-15 min-h-max w-[70%] bg-gray-200 bottom-[40%] left-[50%] translate-x-[-50%] p-5 rounded shadow-md'>
                <h3 className="text-xl font-semibold mb-2">Feedback</h3>
                <button className="absolute top-2 right-2" onClick={onClose}>
                    <XIcon size={15} />
                </button>
                <div className="text-l flex flex-col gap-y-2">
                    <div dangerouslySetInnerHTML={{ __html: selectedResume.feedback }} />
                    <span className="text-right font-semibold">Score: {selectedResume.score || 0}</span>
                </div>
            </div>
        )
    );
}

export default FeedbackModal;
