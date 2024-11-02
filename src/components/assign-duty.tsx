import config from '@/config'
import { useEffect, useState } from 'react'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    ColumnDef,
    flexRender,
    getCoreRowModel,
    useReactTable,
} from "@tanstack/react-table"
import { toast } from "@/hooks/use-toast"
import { EyeOpenIcon } from "@radix-ui/react-icons"
import FeedbackModal from './feedback-modal'
import { set } from 'react-hook-form'

export interface Resume {
    id: number
    content: string
    state: string
    email: string
    score: number,
    feedback: string
}

export interface Judge {
    id: number
    name: string
}

interface AssignDutyProps {
    judge: Judge
    assignedResumes: Resume[]
}

const getStatusClass = (state: string) => {
    switch (state.toLowerCase()) {
    case 'pending':
        return 'text-yellow-600 bg-yellow-100 px-2 py-1 rounded'
    case 'finished':
        return 'text-blue-600 bg-blue-100 px-2 py-1 rounded'
    case 'approved':
        return 'text-green-600 bg-green-100 px-2 py-1 rounded'
    case 'archived':
        return 'text-gray-600 bg-gray-100 px-2 py-1 rounded'
    default:
        return 'text-muted-foreground bg-muted px-2 py-1 rounded'
    }
}

export default function AssignDuty({ judge, assignedResumes }: AssignDutyProps) {
    const [resumes, setResumes] = useState<Resume[]>([])
    const [loading, setLoading] = useState<boolean>(true)
    const [selectedResume, setSelectedResume] = useState<Resume | null>(null)
    const [isOpen, setIsOpen] = useState<boolean>(false)
    useEffect(() => {
        const fetchResumes = async () => {
            setLoading(true)
            try {
                const response = await fetch(`${config.api_url}/judge/${judge.id}`, {
                    credentials: 'include'
                })
                const data = await response.json()
                setResumes(data)
            } catch (error) {
                console.error("Error fetching judge's resumes:", error)
                toast({
                    title: "Error",
                    description: "Failed to fetch resumes. Please try again.",
                    variant: "destructive",
                })
            } finally {
                setLoading(false)
            }
        }

        fetchResumes()
    }, [judge.id])

    useEffect(() => {
        setResumes((prevResumes) => {
            return prevResumes.filter(resume =>
                !assignedResumes.some(assigned => assigned.id === resume.id)
            )
        })
    }, [assignedResumes])

    const handleStatusChange = async (resumeId: number, newStatus: string) => {
        try {
            switch (newStatus) {
            case 'approved' : {
                const response = await fetch(`${config.api_url}/resume/approve`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ resumeId }),
                    credentials: 'include'
                })

                if (!response.ok) {
                    throw new Error('Failed to update resume status')
                }
                break;
            }
            case 'pending': {
                const response = await fetch(`${config.api_url}/resume/reject`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ resumeId }),
                    credentials: 'include'
                })

                if (!response.ok) {
                    throw new Error('Failed to update resume status')
                }
                break;
            }
            default:
                throw new Error('Failed to update resume status')
            }

            setResumes(prevResumes =>
                prevResumes.map(resume =>
                    resume.id === resumeId
                        ? { ...resume, state: newStatus }
                        : resume
                )
            )

            toast({
                title: "Status Updated",
                description: `Resume status changed to ${newStatus}`,
            })
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to update resume status. Please try again.",
                variant: "destructive",
            })
        }
    }

    const columns: ColumnDef<Resume>[] = [
        {
            accessorKey: "email",
            header: "Email",
        },
        {
            accessorKey: "state",
            header: "Status",
            cell: ({ row }) => {
                const resume = row.original
                const isFinished = resume.state.toLowerCase() === 'finished'
                return isFinished ? (
                    <Select
                        onValueChange={(value) => handleStatusChange(resume.id, value)}
                        defaultValue={resume.state}
                    >
                        <SelectTrigger className={getStatusClass(resume.state)}>
                            <SelectValue>{resume.state}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="approved">Approved</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                        </SelectContent>
                    </Select>
                ) : (
                    <span className={getStatusClass(resume.state)}>
                        {resume.state}
                    </span>
                )
            },
        },
        {
            accessorKey: "content",
            header: "Email Content",
            cell: ({ row }) => (
                <div 
                    className="max-h-40 overflow-y-auto"
                    dangerouslySetInnerHTML={{ __html: row.original.content }}
                />
            ),
        },
        {
            accessorKey: "actions",
            header: "Actions",
            cell: ({ row }) => (
                <button
                    className={`${row.original.state === 'pending' ? "text-gray-300 cursor-default" : "text-gray-500 hover:text-gray-800" }`}
                    onClick={() => {
                        const resume = row.original
                        if (resume.state === 'pending') {
                            toast({
                                title: "Error",
                                description: "Cannot view feedback for pending resumes.",
                                variant: "destructive",
                            })
                            return
                        }
                        setSelectedResume(resume);
                        setIsOpen(true);
                    }}
                >
                    <EyeOpenIcon width={20} height={20}/>
                </button>
            ),
        }
    ]
    
    const table = useReactTable({
        data: resumes,
        columns,
        getCoreRowModel: getCoreRowModel(),
    })
    
    if (loading) return <div>Loading resumes for {judge.name}...</div>

    return (
        <div>
            {/* Main content wrapper */}
            <div className={`p-4 border rounded-md shadow-md bg-white mb-4 ${isOpen ? 'filter blur-sm' : ''}`}>
                <div className="flex justify-between">
                    <h2 className="text-xl font-semibold mb-2">Judge: {judge.name}</h2>
                    <h2 className="text-lg font-semibold mb-2 text-gray-600">Total: {resumes.length}</h2>
                </div>
                {resumes.length === 0 ? (
                    <p>No resumes assigned to this judge.</p>
                ) : (
                    <Table>
                        <TableHeader>
                            {table.getHeaderGroups().map((headerGroup) => (
                                <TableRow key={headerGroup.id}>
                                    {headerGroup.headers.map((header) => (
                                        <TableHead key={header.id}>
                                            {header.isPlaceholder
                                                ? null
                                                : flexRender(
                                                    header.column.columnDef.header,
                                                    header.getContext()
                                                )}
                                        </TableHead>
                                    ))}
                                </TableRow>
                            ))}
                        </TableHeader>
                        <TableBody>
                            {table.getRowModel().rows?.length ? (
                                table.getRowModel().rows.map((row) => (
                                    <TableRow
                                        key={row.id}
                                        data-state={row.getIsSelected() && "selected"}
                                    >
                                        {row.getVisibleCells().map((cell) => (
                                            <TableCell key={cell.id}>
                                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={columns.length} className="h-24 text-center">
                                        No results.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                )}
            </div>

            {selectedResume && (
                <FeedbackModal
                    selectedResume={selectedResume}
                    isOpen={isOpen}
                    onClose={() => setIsOpen(false)}
                    className="fixed inset-0 flex items-center justify-center z-50"
                />
            )}
        </div>
    );
}
