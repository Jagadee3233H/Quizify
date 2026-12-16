import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, Download, Filter, ChevronDown, Award, Users, TrendingUp, Clock, FileQuestion } from 'lucide-react';
import { hostApi } from '../../services/hostApi';
import toast from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button'
import Table from '../../components/ui/Table'
import Pagination from '../../components/ui/Pagination'
import Chart from '../../components/ui/Chart'
import { Loader } from '../../components/ui/Loader'
import { formatTime, getTimeAgo, formatDisplayName } from '../../utils/helpers'

const sortOptions = [
  { value: 'submittedAt,desc', label: 'Newest First' },
  { value: 'submittedAt,asc', label: 'Oldest First' },
  { value: 'percentage,desc', label: 'Highest Score' },
  { value: 'percentage,asc', label: 'Lowest Score' },
];

export default function QuizPerformance() {
  const { id } = useParams()
  const [performance, setPerformance] = useState(null)
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalPages: 1, totalDocs: 0 })
  const [filters, setFilters] = useState({ sortBy: 'submittedAt', sortOrder: 'desc' })

  useEffect(() => {
    fetchPerformance()
  }, [id, pagination.page, filters.sortBy, filters.sortOrder])

  const fetchPerformance = async () => {
    setLoading(true)
    try {
      const response = await hostApi.getQuizPerformance(id, {
        page: pagination.page,
        limit: pagination.limit,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      })
      const data = response.data.data
      setPerformance(data)
      setPagination({
        page: data.pagination?.page || 1,
        limit: data.pagination?.limit || 20,
        totalPages: data.pagination?.totalPages || 1,
        totalDocs: data.pagination?.totalDocs || 0,
      })
    } catch (error) {
      toast.error('Failed to load performance data')
    } finally {
      setLoading(false)
    }
  }

  const handleSortChange = (value) => {
    const [sortBy, sortOrder] = value.split(',')
    setFilters(prev => ({ ...prev, sortBy, sortOrder }))
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const getScoreBadgeVariant = (percentage) => {
    if (percentage >= 80) return 'success'
    if (percentage >= 60) return 'primary'
    if (percentage >= 40) return 'warning'
    return 'error'
  }

  const handleExportCsv = () => {
    if (!performance?.attempts?.length) {
      toast.error('No attempts to export')
      return
    }
    const headers = ['Student Name', 'Student Email', 'Marks Obtained', 'Total Marks', 'Percentage', 'Correct', 'Total Questions', 'Time Taken (s)', 'Submitted At']
    const rows = performance.attempts.map(a => [
      `"${formatDisplayName(a.studentId?.name, 'Unknown').replace(/"/g, '""')}"`,
      `"${(a.studentId?.email || '').replace(/"/g, '""')}"`,
      a.marksObtained,
      a.totalMarks,
      `${a.percentage}%`,
      a.correctAnswers,
      a.totalQuestions,
      a.timeTaken || 0,
      new Date(a.submittedAt).toISOString(),
    ].join(','))
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `quiz-performance-${id}.csv`
    link.click()
    URL.revokeObjectURL(url)
    toast.success('Performance CSV exported!')
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link to="/host/quizzes" className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-2xl font-display font-bold text-gray-900">Quiz Performance</h1>
        </div>
        <Card>
          <Table>
            <Table.Body emptyMessage="Loading..." emptyColSpan={7} />
          </Table>
        </Card>
      </div>
    )
  }

  if (!performance) return null

  const { quiz, attempts, totalAttempts, averageScore, passRate } = performance

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/host/quizzes" className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-display font-bold text-gray-900">Quiz Performance</h1>
          <p className="text-gray-600 mt-1">{quiz?.title || 'Quiz'}</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={handleExportCsv} leftIcon={<Download className="w-4 h-4" />}>
            Export CSV
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Questions</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {performance.totalQuestions ?? quiz?.questionCount ?? 0}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-warning-100 text-warning-600 flex items-center justify-center">
              <FileQuestion className="w-6 h-6" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Attempts</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{totalAttempts}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center">
              <Award className="w-6 h-6" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Average Score</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{averageScore}%</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-success-100 text-success-600 flex items-center justify-center">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Pass Rate</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{passRate}%</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-warning-100 text-warning-600 flex items-center justify-center">
              <Target className="w-6 h-6" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Participants</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {performance.totalParticipants ?? new Set(attempts.filter(a => a.studentId?._id).map(a => a.studentId._id)).size}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-secondary-100 text-secondary-600 flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </Card>
      </div>

      {/* Score Distribution Chart */}
      <Card>
        <h2 className="section-title mb-4">Score Distribution</h2>
        <div className="grid lg:grid-cols-2 gap-6">
          <div>
            <Chart
              type="bar"
              data={[
                { range: '90-100%', count: attempts.filter(a => a.percentage >= 90).length },
                { range: '80-89%', count: attempts.filter(a => a.percentage >= 80 && a.percentage < 90).length },
                { range: '70-79%', count: attempts.filter(a => a.percentage >= 70 && a.percentage < 80).length },
                { range: '60-69%', count: attempts.filter(a => a.percentage >= 60 && a.percentage < 70).length },
                { range: '50-59%', count: attempts.filter(a => a.percentage >= 50 && a.percentage < 60).length },
                { range: 'Below 50%', count: attempts.filter(a => a.percentage < 50).length },
              ]}
              xKey="range"
              yKeys={['count']}
              height={300}
              colors={['#6366f1']}
              showGrid
              showTooltip
            />
          </div>
          <div>
            <Chart
              type="pie"
              data={[
                { label: `Passed (≥${quiz?.passingScore ?? 50}%)`, value: attempts.filter(a => a.percentage >= (quiz?.passingScore ?? 50)).length },
                { label: `Failed (<${quiz?.passingScore ?? 50}%)`, value: attempts.filter(a => a.percentage < (quiz?.passingScore ?? 50)).length },
              ]}
              xKey="label"
              yKeys={['value']}
              height={300}
              colors={['#22c55e', '#ef4444']}
              showLegend
              showTooltip
            />
          </div>
        </div>
      </Card>

      {/* Attempts Table */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="section-title">Student Attempts ({totalAttempts})</h2>
          <div className="relative">
            <Filter className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <select
              value={`${filters.sortBy},${filters.sortOrder}`}
              onChange={(e) => handleSortChange(e.target.value)}
              className="input pl-9 pr-8 py-2.5 w-52"
            >
              {sortOptions.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {attempts.length === 0 ? (
          <div className="empty-state py-12">
            <Award className="empty-state-icon" />
            <h3 className="empty-state-title">No attempts yet</h3>
            <p className="empty-state-description">Student attempts will appear here once they take the quiz</p>
          </div>
        ) : (
          <>
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Student</Table.HeaderCell>
                  <Table.HeaderCell align="center">Score</Table.HeaderCell>
                  <Table.HeaderCell align="center">Accuracy</Table.HeaderCell>
                  <Table.HeaderCell align="center">Correct/Total</Table.HeaderCell>
                  <Table.HeaderCell align="center">Time</Table.HeaderCell>
                  <Table.HeaderCell align="center">Date</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {attempts.map((attempt) => (
                  <Table.Row key={attempt._id}>
                    <Table.Cell>
                      <div>
                        <p className="font-medium text-gray-900">{formatDisplayName(attempt.studentId?.name, 'Unknown')}</p>
                        <p className="text-sm text-gray-500">{attempt.studentId?.email}</p>
                      </div>
                    </Table.Cell>
                    <Table.Cell align="center">
                      <span className="font-semibold text-gray-900">{attempt.marksObtained}/{attempt.totalMarks}</span>
                    </Table.Cell>
                    <Table.Cell align="center">
                      <Badge variant={getScoreBadgeVariant(attempt.percentage)}>
                        {attempt.percentage}%
                      </Badge>
                    </Table.Cell>
                    <Table.Cell align="center">
                      <span className="font-mono text-gray-700">{attempt.correctAnswers}/{attempt.totalQuestions}</span>
                    </Table.Cell>
                    <Table.Cell align="center">
                      <span className="font-mono text-gray-700">{formatTime(attempt.timeTaken || 0)}</span>
                    </Table.Cell>
                    <Table.Cell align="center">
                      <span className="text-gray-600">{getTimeAgo(attempt.submittedAt)}</span>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>

            {pagination.totalPages > 1 && (
              <div className="flex justify-center mt-6 pt-4 border-t border-gray-100">
                <Pagination
                  currentPage={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
                />
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  )
}

import { Link } from 'react-router-dom'
import { Target } from 'lucide-react'