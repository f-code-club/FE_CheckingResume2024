import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base64_to_pdf_url } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Menu, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ResumeViewer } from '@/components/resume-viewer';
import { toast } from '@/hooks/use-toast';
import config from '@/config';

interface UnapprovedResumeData {
    id: number;
    data: string;
    judge_name: string;
    feedback: string;
}

export const ResumeApprovalPage: React.FC = () => {
    const [sidebarOpen, setSidebarOpen] = useState(true);

    const { isLoading, isError, data, error } = useQuery<
        UnapprovedResumeData,
        Error
    >({
        queryKey: ['unapproved-resume'],
        queryFn: async () => {
            const response = await fetch(
                `${config.api_url}/resume/admin/get-unapproved`,
                {
                    credentials: 'include',
                },
            );
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message);
            }
            const data = await response.json();
            const resumeData: UnapprovedResumeData = {
                id: data.id,
                data: base64_to_pdf_url(data.data),
                judge_name: data.judge_name,
                feedback: data.feedback,
            };
            return resumeData;
        },
        staleTime: Infinity,
    });

    const approveResume = async (id: number | undefined) => {
        if (id === undefined) {
            toast({
                description: 'Null resume id',
                variant: 'destructive',
            });
            return;
        }
        const data = { id };

        try {
            const response = await fetch(
                `${config.api_url}/resume/admin/approve`,
                {
                    method: 'POST',
                    headers: {
                        Accept: 'application/json',
                        'Content-Type': 'application/json',
                    },
                    credentials: 'include',
                    body: JSON.stringify(data),
                },
            );

            if (response.ok) {
                toast({ description: 'Approved resume' });
            } else {
                const error = await response.json();
                toast({
                    title: 'Failed to approve resume',
                    description: error.message,
                    variant: 'destructive',
                });
            }
        } catch (error) {
            toast({
                title: 'Failed to approve resume',
                description:
                    error instanceof Error ? error.message : 'Unknown error',
                variant: 'destructive',
            });
        }
    };

    const memoizedResumeViewer = useMemo(
        () => (
            <ResumeViewer
                isPending={isLoading}
                isError={isError}
                data={data?.data || null}
                error={error}
            />
        ),
        [isLoading, isError, data, error],
    );

    return (
        <div className="flex h-screen bg-gray-100">
            <div className="flex-grow overflow-hidden">
                <div className="h-full flex flex-col">
                    <header className="bg-white shadow-sm p-4 flex justify-between items-center">
                        <h1 className="text-2xl font-bold text-gray-800">
                            Resumé Review System
                        </h1>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSidebarOpen(!sidebarOpen)}
                        >
                            <Menu className="h-6 w-6" />
                        </Button>
                    </header>
                    <main className="flex-grow overflow-hidden">
                        {memoizedResumeViewer}
                    </main>
                </div>
            </div>
            <AnimatePresence>
                {sidebarOpen && (
                    <motion.div
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{
                            type: 'spring',
                            stiffness: 300,
                            damping: 30,
                        }}
                        className="w-full sm:w-96 bg-white shadow-lg"
                    >
                        <Card className="h-full flex flex-col">
                            <CardContent className="w-full flex-grow p-4 flex flex-col">
                                <div
                                    dangerouslySetInnerHTML={{
                                        __html: data?.feedback || (
                                            <p>there is no feedback yet</p>
                                        ),
                                    }}
                                />
                            </CardContent>
                            <CardFooter>
                                <Button
                                    onClick={() => approveResume(data?.id)}
                                    className="w-full sm:w-auto transition-all duration-200 ease-in-out transform hover:scale-105"
                                >
                                    <Send className="w-4 h-4 mr-2" /> Approve
                                </Button>
                            </CardFooter>
                        </Card>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
