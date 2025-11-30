import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { sql } from '@/lib/db'

// 获取指定月份的所有跑步记录
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const year = searchParams.get('year') || new Date().getFullYear().toString()
    const month = searchParams.get('month') || String(new Date().getMonth() + 1).padStart(2, '0')

    // 计算月份的第一天和最后一天
    const startDate = `${year}-${month}-01`
    const endDate = new Date(parseInt(year), parseInt(month), 0).toISOString().split('T')[0]

    // 查询指定月份的所有跑步记录
    const records = await sql`
      SELECT 
        rr.id, 
        rr.user_id, 
        u.name, 
        u.student_id, 
        rr.date, 
        rr.distance, 
        rr.image_url
      FROM running_records rr
      JOIN users u ON rr.user_id = u.id
      WHERE rr.date BETWEEN ${startDate} AND ${endDate}
      ORDER BY rr.date ASC, u.name ASC
    `

    return NextResponse.json(records)
  } catch (error) {
    console.error('Error getting admin data:', error)
    return NextResponse.json(
      { error: 'Failed to get admin data' },
      { status: 500 }
    )
  }
}