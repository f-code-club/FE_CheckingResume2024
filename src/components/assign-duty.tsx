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

export interface Resume {
  id: number
  content: string
  state: string
  email: string
}

export interface Judge {
  id: number
  name: string
}

interface AssignDutyProps {
  judge: Judge
  assignedCandidates: Resume[]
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

export default function AssignDuty({ judge, assignedCandidates }: AssignDutyProps) {
    const [candidates, setCandidates] = useState<Resume[]>([])
    const [loading, setLoading] = useState<boolean>(true)

    useEffect(() => {
        const fetchCandidates = async () => {
            setLoading(true)
            try {
                const response = await fetch(`${config.api_url}/judge/${judge.id}`, {
                    credentials: 'include'
                })
                const data = await response.json()
                setCandidates(data)
            } catch (error) {
                console.error('Error fetching candidates:', error)
                toast({
                    title: "Error",
                    description: "Failed to fetch candidates. Please try again.",
                    variant: "destructive",
                })
            } finally {
                setLoading(false)
            }
        }

        fetchCandidates()
    }, [judge.id])

    useEffect(() => {
        setCandidates((prevCandidates) => {
            return prevCandidates.filter(candidate =>
                !assignedCandidates.some(assigned => assigned.id === candidate.id)
            )
        })
    }, [assignedCandidates])

    const handleStatusChange = async (candidateId: number, newStatus: string) => {
        try {
            const response = await fetch(`${config.api_url}/candidate/${candidateId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ state: newStatus }),
                credentials: 'include'
            })

            if (!response.ok) {
                throw new Error('Failed to update candidate status')
            }

            setCandidates(prevCandidates =>
                prevCandidates.map(candidate =>
                    candidate.id === candidateId
                        ? { ...candidate, state: newStatus }
                        : candidate
                )
            )

            toast({
                title: "Status Updated",
                description: `Candidate status changed to ${newStatus}`,
            })
        } catch (error) {
            console.error('Error updating candidate status:', error)
            toast({
                title: "Error",
                description: "Failed to update candidate status. Please try again.",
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
                const candidate = row.original
                const isFinished = candidate.state.toLowerCase() === 'finished'
                return isFinished ? (
                    <Select
                        onValueChange={(value) => handleStatusChange(candidate.id, value)}
                        defaultValue={candidate.state}
                    >
                        <SelectTrigger className={getStatusClass(candidate.state)}>
                            <SelectValue>{candidate.state}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="approved">Approved</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                        </SelectContent>
                    </Select>
                ) : (
                    <span className={getStatusClass(candidate.state)}>
                        {candidate.state}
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
    ]

    const table = useReactTable({
        data: candidates,
        columns,
        getCoreRowModel: getCoreRowModel(),
    })

    if (loading) return <div>Loading candidates for {judge.name}...</div>

    return (
        <div className="p-4 border rounded-md shadow-md bg-white mb-4">
            <h2 className="text-xl font-semibold mb-2">Judge: {judge.name}</h2>
            {candidates.length === 0 ? (
                <p>No candidates assigned to this judge.</p>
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
    )
}
