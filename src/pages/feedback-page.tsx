import React, { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { base64_to_pdf_url } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Menu } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { ResumeViewer } from '@/components/resume-viewer'
import FeedbackEditor from '@/components/feedback-editor'
import config from '@/config'

interface ResumeData {
    data: string
    id: number
}

export const FeedbackPage: React.FC = () => {
    const [sidebarOpen, setSidebarOpen] = useState(true)
    const [editorContent, setEditorContent] = useState<string>('')
    const [sidebarWidth, setSidebarWidth] = useState(384)

    const { isLoading, isError, data, error } = useQuery<ResumeData, Error>({
        queryKey: ['resume_url'],
        queryFn: async () => {
            const response = await fetch(`${config.api_url}/resume`, {
                credentials: 'include',
            })
            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.message)
            }
            const data = await response.json()
            const resumeData: ResumeData = {
                data: base64_to_pdf_url(data.data),
                id: data.id,
            }
            return resumeData
        },
        staleTime: Infinity,
    })

    const memoizedResumeViewer = useMemo(() => (
        <ResumeViewer
            isPending={isLoading}
            isError={isError}
            data={data?.data || null}
            error={error}
        />
    ), [isLoading, isError, data, error])

    const handleResize = (e: React.MouseEvent) => {
        const startX = e.clientX
        const initialSidebarWidth = sidebarWidth

        const onMouseMove = (moveEvent: MouseEvent) => {
            const deltaX = moveEvent.clientX - startX
            let newWidth = initialSidebarWidth - deltaX
            if (newWidth < 200) newWidth = 200
            if (newWidth > 600) newWidth = 600
            setSidebarWidth(newWidth)
        }

        const onMouseUp = () => {
            window.removeEventListener('mousemove', onMouseMove)
            window.removeEventListener('mouseup', onMouseUp)
        }

        window.addEventListener('mousemove', onMouseMove)
        window.addEventListener('mouseup', onMouseUp)
    }

    return (
        <div className="flex h-screen bg-gray-100">
            <div style={{ width: `calc(100% - ${sidebarWidth}px)` }} className="overflow-hidden">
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
                        style={{ width: `${sidebarWidth}px` }}
                        className="bg-white shadow-lg flex flex-col relative"
                    >
                        <div
                            className="absolute left-0 top-0 bottom-0 cursor-col-resize w-1 bg-gray-300 hover:bg-gray-400 transition-colors"
                            onMouseDown={handleResize}
                        />
                        <Card className="h-full flex-grow flex flex-col overflow-hidden">
                            <CardContent className="flex-grow p-4 overflow-hidden">
                                <div className="h-full overflow-y-auto">
                                    {data === null ? (
                                        <div />
                                    ) : (
                                        <FeedbackEditor resume_id={data?.id} editorValue={editorContent} setEditorValue={setEditorContent} />
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
