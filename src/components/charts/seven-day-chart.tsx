'use client';

import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import type { DailySalesPoint } from '@/types/domain';
import { formatCompactIDR, formatIDR } from '@/lib/utils';

export function SevenDayChart({ data }: { data: DailySalesPoint[] }) {
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 24, right: 4, left: 4, bottom: 0 }}>
          <XAxis
            dataKey="dayShort"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fontWeight: 600, fill: '#64748B' }}
          />
          <Tooltip
            cursor={{ fill: 'rgba(11, 107, 79, 0.06)' }}
            formatter={(value: number) => [formatIDR(value), 'Omzet']}
            contentStyle={{
              borderRadius: '14px',
              border: '1px solid #E2E8F0',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="revenue" radius={[8, 8, 4, 4]} maxBarSize={38}>
            {data.map((entry) => (
              <Cell
                key={entry.date}
                fill={entry.isPeak ? '#059669' : '#E2E8F0'}
              />
            ))}
            <LabelList
              dataKey="revenue"
              position="top"
              formatter={(val: number, idx?: number) => {
                const point = typeof idx === 'number' ? data[idx] : undefined;
                if (point && point.isPeak && val > 0) {
                  return formatCompactIDR(val).replace('Rp ', 'Rp ');
                }
                return '';
              }}
              style={{ fontSize: '10px', fontWeight: 700, fill: '#0B6B4F' }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
