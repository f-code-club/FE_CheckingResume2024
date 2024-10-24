import React, { useState, useEffect } from 'react'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { CardContent, CardHeader } from '@/components/ui/card'
import { Send, Info } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useToast } from '@/hooks/use-toast'
import MinimalTiptapEditor from './minimal-tiptap/minimal-tiptap'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import config from '@/config'
import { useLocalStorage } from '@/hooks/use-local-storage'
import { Input } from './ui/input'

interface FeedbackEditorProps {
    resume_id: number | undefined
}

interface Feedback {
    id: number,
    score: number,
    feedback: string
}

export const FeedbackEditor: React.FC<FeedbackEditorProps> = ({ resume_id })  => {
    const { toast } = useToast()
    const [score, setScore] = useState(0);
    const [feedback, setFeedback] = useState('');
    const [guideVisible, setGuideVisible] = useLocalStorage('guideVisible', true);

    const sendFeedback = async () => {
        try {
            if (resume_id === undefined) {
                throw new Error('No resume loaded');
            }

            // TODO: add component for score
            const data: Feedback = { id: resume_id, score, feedback }
            const response = await fetch(`${config.api_url}/resume/feedback`, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify(data),
            })

            if (!response.ok) {
                throw new Error('Failed to process feedback');
            } 

            toast({ description: 'Feedback sent successfully!' })
            setFeedback('')
            setGuideVisible(true)
        } catch (error) {
            toast({
                title: 'Error sending feedback',
                description: error instanceof Error ? error.message : 'Unknown error',
                variant: 'destructive',
            })
        }
    }

    useEffect(() => {
        if (!resume_id) {
            toast({
                title: 'Resume notification',
                description: 'There are no resumes available!',
                variant: 'destructive',
            })
        }
    }, [resume_id, toast])

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col w-full h-full"
            >
                <CardHeader className="border-b border-gray-200">
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-700">
                                    <Info className="h-5 w-5" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Provide your feedback for the resume here.</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </CardHeader>
                <CardContent className="p-4">
                    {guideVisible && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="mb-4 bg-gray-50 p-3 rounded-md text-sm text-gray-600 flex items-center justify-between"
                        >
                            <p>
                                <strong>Tip:</strong> <strong>RIGHT CLICK</strong> to open format options.
                            </p>
                            <Button variant="ghost" size="sm" onClick={() => setGuideVisible(false)} className="text-gray-500 hover:text-gray-700">
                                Dismiss
                            </Button>
                        </motion.div>
                    )}
                    <div className="border border-gray-200 rounded-md">
                        <MinimalTiptapEditor
                            value={feedback}
                            onChange={setFeedback}
                            className="w-full min-h-[200px]"
                            editorContentClassName="p-4"
                            output="html"
                            placeholder="Type your feedback here..."
                            autofocus={true}
                            editable={true}
                            editorClassName="focus:outline-none prose max-w-none"
                        />
                    </div>
                    {/* TODO: redesign */}
                    <div className="relative w-full my-5">
                        <Input
                            type="number"
                            id="score"
                            placeholder="Enter score"
                            value={score}
                            onChange={e => setScore(Number(e.target.value))}
                            className="pr-16"
                            min={0}
                            max={100}
                        />
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                            <span className="font-bold">
                                Score
                            </span>
                        </div>
                    </div>
                </CardContent>
                <Button
                    onClick={sendFeedback}
                    className="w-full sm:w-auto bg-primary text-primary-foreground hover:bg-primary/90"
                >
                    <Send className="w-4 h-4 mr-2" /> Send Feedback
                </Button>
            </motion.div>
        </AnimatePresence>
    )
}
