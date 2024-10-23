import React, { useState, useMemo, useEffect, useRef, JSXElementConstructor } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { ResumeViewer } from '@/components/resume-viewer'
import { FeedbackEditor } from '@/components/feedback-editor'
import config from '@/config'
import Slider from 'react-slick'
import { base64_to_pdf_url } from '@/lib/utils'

export interface ResumeData {
    id: number
    subject: string
    content: string
}

interface AllResumes {
    resumes: ResumeData[]
}

export function FeedbackPage() {
    const [sidebarWidth, setSidebarWidth] = useState(384)
    const [selectedResumeIndex, setSelectedResumeIndex] = useState<number>(0)
    const [selectedResumePdf, setSelectedResumePdf] = useState<string | null>(null)
    const [isPdfLoading, setIsPdfLoading] = useState(false)
    const [pdfError, setPdfError] = useState<string | null>(null)
    const sliderRef = useRef<Slider>(null)

    const { isLoading, isError, data, error } = useQuery<AllResumes, Error>({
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
            }))
            return { resumes }
        },
        staleTime: Infinity,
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
            setSelectedResumePdf(data)
        } catch (err) {
            console.error('Error fetching PDF:', err)
            setSelectedResumePdf(null)
            setPdfError('Failed to load PDF. Please try again later.')
        } finally {
            setIsPdfLoading(false)
        }
    }

    useEffect(() => {
        if (data?.resumes && data.resumes.length > 0) {
            const firstResumeId = data.resumes[0].id
            fetchPdfByResumeId(firstResumeId)
        }
    }, [data])

    const settings = {
        dots: false,
        infinite: true,
        speed: 500,
        slidesToShow: 1,
        slidesToScroll: 1,
        arrows: false,
        afterChange: (current: number) => {
            setSelectedResumeIndex(current)
            if (data?.resumes) {
                const currentResumeId = data.resumes[current].id
                fetchPdfByResumeId(currentResumeId)
            }
        },
        vertical: false,
        verticalSwiping: false,
        adaptiveHeight: true,
        
    }
    
    
    const memoizedSlider = useMemo(() => (
        <Slider {...settings} ref={sliderRef}>
            {data?.resumes.map((resume, index) => (
                <div key={resume.id} className="p-4">
                    <Card className="w-full max-w-3xl mx-auto">
                        <CardHeader>
                            <CardTitle className="flex items-center justify-between">
                                <span className="text-2xl font-bold text-primary">{resume.subject}</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="h-[60vh]">
                                <ResumeViewer
                                    isPending={isPdfLoading && selectedResumeIndex === index}
                                    isError={!!pdfError && selectedResumeIndex === index}
                                    data={
                                        selectedResumeIndex === index && selectedResumePdf
                                            ? base64_to_pdf_url(selectedResumePdf)
                                            : null
                                       
                                    }
                                    error={selectedResumeIndex === index ? pdfError : null}
                                />
                                
                            </div>
                            <Separator />
                            <div>
                                <h3 className="text-lg font-semibold mb-2">Mail Content</h3>
                                <ScrollArea className="h-[30vh]">
                                    <div
                                        className="text-sm text-muted-foreground"
                                        dangerouslySetInnerHTML={{ __html: resume.content }}
                                    />
                                </ScrollArea>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            ))}
        </Slider>
    ), [data, selectedResumeIndex, selectedResumePdf, isPdfLoading, pdfError])



   

    const handleNext = () => {
        sliderRef.current?.slickNext()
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

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading...
            </div>
        )
    }

    if (isError) {
        return (
            <div className="flex items-center justify-center h-screen text-red-500">
                Error: {error.message}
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
                            <div className="h-full overflow-y-auto">
                                {data?.resumes && data.resumes.length > 0 ? (
                                    <FeedbackEditor resume_id={data.resumes[selectedResumeIndex].id} />
                                ) : (
                                    <div className="flex items-center justify-center h-full text-gray-500">
                                        No resume selected
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </AnimatePresence>
        </div>
    )
}
