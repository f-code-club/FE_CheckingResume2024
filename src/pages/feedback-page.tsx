import React, { useState, useMemo, useEffect, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { EmailWithResumeViewer } from '@/components/resume-viewer'
import { FeedbackEditor } from '@/components/feedback-editor'
import config from '@/config'
import Slider from 'react-slick'
import { base64_to_pdf_url } from '@/lib/utils'
import { formatDate } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'
export interface ResumeData {
    id: number
    subject: string
    content: string
    createdAt: Date
}

interface HistoryEntry {
    id: number
    subject: string
    content: string
    createdAt: string,
    pdf: string
}

interface AllResumes {
    resumes: ResumeData[]
}

interface ResumeHistory {
    history: HistoryEntry[]
}

export function FeedbackPage() {
    const [sidebarWidth, setSidebarWidth] = useState(384)
    const [selectedResumeIndex, setSelectedResumeIndex] = useState<number>(0)
    const [selectedResumePdf, setSelectedResumePdf] = useState<string | null>(null)
    const [isPdfLoading, setIsPdfLoading] = useState(false)
    const [pdfError, setPdfError] = useState<string | null>(null)
    const [activeTab, setActiveTab] = useState<'history' | 'feedback'>('history')
    const sliderRef = useRef<Slider>(null)
    const queryClient = useQueryClient()

    const { isLoading: isResumesLoading, isError: isResumesError, data: resumesData, error: resumesError } = useQuery<AllResumes, Error>({
        queryKey: ['all_resumes'],
        queryFn: async () => {
            const response = await fetch(`${config.api_url}/resume/`, {
                credentials: 'include',
            })
            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.message)
            }
            const jsonResponse = await response.json()
            
            const resumes: ResumeData[] = jsonResponse.map((resume: any) => ({
                id: resume.id,
                subject: resume.subject,
                content: resume.content,
                createdAt: formatDate(new Date(resume.createdAt))
            }))
            return { resumes }
        },
        staleTime: Infinity,
    })

    const { isLoading: isHistoryLoading, isError: isHistoryError, data: historyData, error: historyError } = useQuery<ResumeHistory, Error>({
        queryKey: ['resume_history', selectedResumeIndex],
        queryFn: async () => {
            if (!resumesData?.resumes[selectedResumeIndex]) {
                throw new Error('No resume selected')
            }
            const response = await fetch(`${config.api_url}/resume/${resumesData.resumes[selectedResumeIndex].id}/history`, {
                credentials: 'include',
            })
            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.message)
            }
            const jsonResponse = await response.json()
            return { history: jsonResponse }
        },
        enabled: !!resumesData?.resumes[selectedResumeIndex],
        staleTime: 60000, // Refetch every minute
    })

    const fetchPdfByResumeId = async (resumeId: number) => {
        setIsPdfLoading(true)
        setPdfError(null)
        try {
            const response = await fetch(`${config.api_url}/resume/${resumeId}/pdf`, {
                credentials: 'include',
                headers: {
                    'Accept': 'application/pdf'
                }
            })
            if (!response.ok) {
                const error = await response.text()
                throw new Error(error)
            }
            const data = await response.text()
            return data
        } catch (err) {
            console.error('Error fetching PDF:', err)
            setPdfError('Failed to load PDF. Please try again later.')
            return null
        } finally {
            setIsPdfLoading(false)
        }
    }

    useEffect(() => {
        if (resumesData?.resumes && resumesData.resumes.length > 0) {
            const firstResumeId = resumesData.resumes[0].id
            fetchPdfByResumeId(firstResumeId).then(setSelectedResumePdf)
        }
    }, [resumesData])

    useEffect(() => {
        if (historyData?.history) {
            historyData.history.forEach(entry => {
                
                if (!entry.pdf) {
                    fetchPdfByResumeId(entry.id).then(pdfData => {
                        if (pdfData) {
                            queryClient.setQueryData<ResumeHistory>(['resume_history', selectedResumeIndex], old => ({
                                history: old?.history.map(e => e.id === entry.id ? { ...e, pdfData } : e) ?? []
                            }))
                        }
                    })
                }
            })
        }
    }, [historyData, queryClient, selectedResumeIndex])

    const settings = {
        dots: false,
        infinite: true,
        speed: 500,
        slidesToShow: 1,
        slidesToScroll: 1,
        arrows: false,
        afterChange: (current: number) => {
            setSelectedResumeIndex(current)
            if (resumesData?.resumes) {
                const currentResumeId = resumesData.resumes[current].id
                fetchPdfByResumeId(currentResumeId).then(setSelectedResumePdf)
            }
        },
        vertical: false,
        verticalSwiping: false,
        adaptiveHeight: true,
    }
    console.log(resumesData);
    
    const memoizedSlider = useMemo(() => (
        <Slider {...settings} ref={sliderRef}>
            {resumesData?.resumes.map((resume, index) => (
                <div key={resume.id} className="p-4">
                    <Card className="w-full max-w-3xl mx-auto">
                        <CardHeader>
                            <CardTitle className="flex items-center justify-between">
                                <span className="text-2xl font-bold text-primary">{resume.subject}</span>
                            </CardTitle>
                            <div className='flex justify-between'>
                                <span>Date: {new Date(resume.createdAt).toLocaleString()}</span>
                                <span className=''>{index + 1}</span>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="h-[80vh]">
                                
                                <EmailWithResumeViewer 
                                    isPending={isPdfLoading && selectedResumeIndex === index}
                                    isError={!!pdfError && selectedResumeIndex === index}
                                    resumeData={
                                        selectedResumeIndex === index && selectedResumePdf
                                            ? base64_to_pdf_url(selectedResumePdf)
                                            : null
                                    }
                                    emailContent={resume.content}
                                    error={selectedResumeIndex === index ? pdfError : null}
                                />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            ))}
        </Slider>
    ), [resumesData, selectedResumeIndex, selectedResumePdf, isPdfLoading, pdfError])

    const handleNext = () => {
        if (sliderRef.current) {
            sliderRef.current.slickNext()
        }
        
        
    }

    const handlePrevious = () => {
        sliderRef.current?.slickPrev()
    }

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

    const handleSelectHistoryEntry = (historyEntry: HistoryEntry) => {
        const resumeIndex = resumesData?.resumes.findIndex(resume => resume.id === historyEntry.id) ?? -1
        if (resumeIndex !== -1) {
            setSelectedResumeIndex(resumeIndex)
            sliderRef.current?.slickGoTo(resumeIndex)
            if (historyEntry.pdf) {
                setSelectedResumePdf(historyEntry.pdf)
            } else {
                fetchPdfByResumeId(historyEntry.id).then(setSelectedResumePdf)
            }
        }
    }

    // if (isResumesLoading || isHistoryLoading) {
    //     return (
    //         <div className="flex items-center justify-center h-screen">
    //             <Loader2 className="mr-2 h-4 w-4 animate-spin" />
    //             Test
    //         </div>
    //     )
    // }

    if (isResumesError || isHistoryError) {
        return (
            <div className="flex items-center justify-center h-screen text-red-500">
                Error: {resumesError?.message || historyError?.message}
            </div>
        )
    }

    return (
        <div className="flex h-screen bg-gray-100">
            <div style={{ width: `calc(100% - ${sidebarWidth}px)` }} className="overflow-hidden">
                <div className="h-full flex flex-col relative">
                    <header className="bg-white shadow-sm p-4 flex justify-between items-center">
                        <h1 className="text-2xl font-bold text-gray-800">
                            Resumé Review System
                        </h1>
                    </header>
                    <main className="flex-grow overflow-hidden relative">
                        {resumesData?.resumes && resumesData.resumes.length > 0 && (
                            <>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="absolute left-0 top-1/2 transform -translate-y-1/2 z-10"
                                    onClick={handlePrevious}
                                >
                                    <ChevronLeft className="h-8 w-8" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="absolute right-0 top-1/2 transform -translate-y-1/2 z-10"
                                    onClick={handleNext}
                                >
                                    <ChevronRight className="h-8 w-8" />
                                </Button>
                            </>
                        )}
                        {memoizedSlider}
                    </main>
                </div>
            </div>
            <AnimatePresence>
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
                            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'history' | 'feedback')} className="h-full flex flex-col">
                                <TabsList className="grid w-full grid-cols-2">
                                    <TabsTrigger value="history">History</TabsTrigger>
                                    <TabsTrigger value="feedback">Feedback</TabsTrigger>
                                </TabsList>
                                <TabsContent value="history" className="flex-grow overflow-hidden">
                                    <ScrollArea className="h-full">
                                        {historyData?.history.map((entry) => (
                                            <div key={entry.id} className="mb-4 cursor-pointer" onClick={() => handleSelectHistoryEntry(entry)}>
                                                <EmailWithResumeViewer
                                                    isPending={false}
                                                    isError={false}
                                                    resumeData={entry.pdfData ? base64_to_pdf_url(entry.pdfData) : null}
                                                    emailContent={entry.content}
                                                    error={null}
                                                    compact={true}
                                                />
                                            </div>
                                        ))}
                                    </ScrollArea>
                                </TabsContent>
                                <TabsContent value="feedback" className="flex-grow overflow-hidden">
                                    {resumesData?.resumes && resumesData.resumes.length > 0 ? (
                                        <FeedbackEditor resume_id={resumesData.resumes[selectedResumeIndex].id} />
                                    ) : (
                                        <div className="flex items-center justify-center h-full text-gray-500">
                                            No resume selected
                                        </div>
                                    )}
                                </TabsContent>
                            </Tabs>
                        </CardContent>
                    </Card>
                </motion.div>
            </AnimatePresence>
        </div>
    )
}
