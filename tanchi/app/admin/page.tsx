'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

interface RunningRecord {
  id: number
  user_id: string
  name: string
  student_id: string
  date: string
  distance: number
  image_url: string
}

export default function AdminPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [records, setRecords] = useState<RunningRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString())
  const [selectedMonth, setSelectedMonth] = useState(String(new Date().getMonth() + 1).padStart(2, '0'))

  // 生成年份选项（最近5年）
  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 5 }, (_, i) => (currentYear - i).toString())

  // 生成月份选项
  const months = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))

  // 检查用户是否为管理员
  useEffect(() => {
    if (status === 'authenticated' && session?.user?.role !== 'admin') {
      router.push('/dashboard')
    }
  }, [status, session, router])

  const fetchRecords = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(
        `/api/admin?year=${selectedYear}&month=${selectedMonth}`
      )
      const data = await response.json()
      setRecords(data)
    } catch (error) {
      console.error('Error fetching records:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (session && session.user && session.user.role === 'admin') {
      fetchRecords()
    }
  }, [selectedYear, selectedMonth, session])

  const handleFilterChange = () => {
    fetchRecords()
  }

  // 按日期分组记录
  const recordsByDate = records.reduce((acc, record) => {
    const date = record.date
    if (!acc[date]) {
      acc[date] = []
    }
    acc[date].push(record)
    return acc
  }, {} as Record<string, RunningRecord[]>)

  // 下载数据
  const handleDownload = async () => {
    // 这里可以实现更复杂的下载逻辑，比如生成压缩包
    // 暂时先下载JSON数据
    const dataStr = JSON.stringify(records, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `running_records_${selectedYear}_${selectedMonth}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  if (status === 'loading') {
    return <div className="min-h-screen flex items-center justify-center">加载中...</div>
  }

  if (!session || session.user?.role !== 'admin') {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">管理员后台</h1>
            <p className="text-gray-600">管理跑步记录数据</p>
          </div>
          <button
            onClick={() => router.push('/dashboard')}
            className="btn btn-primary"
          >
            返回仪表盘
          </button>
        </div>

        <div className="card mb-8">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">数据筛选</h2>
            <div className="flex gap-4">
              <div className="form-group">
                <label htmlFor="year" className="form-label">
                  年份
                </label>
                <select
                  id="year"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="input"
                >
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="month" className="form-label">
                  月份
                </label>
                <select
                  id="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="input"
                >
                  {months.map((month) => (
                    <option key={month} value={month}>
                      {month}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end gap-4">
                <button
                  onClick={handleFilterChange}
                  className="btn btn-secondary"
                >
                  应用筛选
                </button>
                <button
                  onClick={handleDownload}
                  className="btn btn-primary"
                  disabled={records.length === 0}
                >
                  下载数据
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">
            {selectedYear}年{selectedMonth}月跑步记录
          </h2>

          {isLoading ? (
            <div className="text-center py-12">
              <p className="text-gray-600">加载中...</p>
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600">暂无数据</p>
            </div>
          ) : (
            <div className="space-y-8">
              {Object.entries(recordsByDate).map(([date, dateRecords]) => (
                <div key={date} className="border-b pb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    {date} ({dateRecords.length}条记录)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {dateRecords.map((record) => (
                      <div key={record.id} className="bg-gray-50 p-4 rounded-md">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-semibold">{record.name}</p>
                            <p className="text-sm text-gray-600">{record.student_id}</p>
                          </div>
                          <p className="text-lg font-bold text-primary">
                            {record.distance} 公里
                          </p>
                        </div>
                        <div className="mt-2">
                          <img
                            src={record.image_url}
                            alt={`${record.name}的跑步记录`}
                            className="w-full h-40 object-cover rounded-md"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}