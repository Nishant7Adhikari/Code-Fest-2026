import React, { useMemo } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts';
import { useLanguage } from '../context/LanguageContext';
import { PieChart as PieChartIcon, BarChart2, Activity } from 'lucide-react';

const COLORS = ['#d4af37', '#0f172a']; // gold and navy

export default function DashboardAnalytics({ cases }) {
  const { t } = useLanguage();

  const analyticsData = useMemo(() => {
    if (!cases || cases.length === 0) return { typeData: [], monthlyData: [], avgTime: 0 };

    let civil = 0;
    let criminal = 0;
    const monthlyCount = {};

    cases.forEach(c => {
      // Type breakdown
      if (c.type === 'civil') civil++;
      if (c.type === 'criminal') criminal++;

      // Monthly breakdown
      if (c.hearing_date || c.next_hearing) {
        const dateStr = c.hearing_date || c.next_hearing;
        const date = new Date(dateStr);
        if (!isNaN(date.getTime())) {
          const month = date.toLocaleString('default', { month: 'short' });
          monthlyCount[month] = (monthlyCount[month] || 0) + 1;
        }
      }
    });

    const typeData = [
      { name: t('civil'), value: civil },
      { name: t('criminal'), value: criminal }
    ];

    const monthlyData = Object.keys(monthlyCount).map(month => ({
      name: month,
      [t('cases')]: monthlyCount[month]
    }));

    // Mock avg time calculation
    const avgTime = 14; 

    return { typeData, monthlyData, avgTime };
  }, [cases, t]);

  if (!cases || cases.length === 0) return null;

  return (
    <div className="mb-8 bg-white dark:bg-legal-800 border border-legal-200 dark:border-legal-700 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-6">
        <Activity className="w-5 h-5 text-gold-500" />
        <h3 className="font-bold text-lg text-legal-900 dark:text-white">
          {t('analytics_overview')}
        </h3>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Metric 1 */}
        <div className="flex flex-col items-center justify-center p-4 bg-legal-50 dark:bg-legal-900 rounded-xl border border-legal-200 dark:border-legal-700">
          <p className="text-4xl font-black text-gold-600 mb-2">{analyticsData.avgTime} Days</p>
          <p className="text-sm font-bold text-legal-600 dark:text-legal-400 text-center uppercase tracking-wider">
            Avg Time to Initial Hearing
          </p>
        </div>

        {/* Donut Chart */}
        <div className="flex flex-col items-center justify-center p-4 bg-legal-50 dark:bg-legal-900 rounded-xl border border-legal-200 dark:border-legal-700 h-64">
          <h4 className="text-xs font-bold text-legal-500 dark:text-legal-400 uppercase tracking-wider mb-2 flex items-center gap-1">
            <PieChartIcon className="w-4 h-4" /> Case Types
          </h4>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={analyticsData.typeData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={70}
                paddingAngle={5}
                dataKey="value"
              >
                {analyticsData.typeData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                itemStyle={{ color: '#0f172a', fontWeight: 'bold' }}
              />
              <Legend verticalAlign="bottom" height={36}/>
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Bar Chart */}
        <div className="flex flex-col items-center justify-center p-4 bg-legal-50 dark:bg-legal-900 rounded-xl border border-legal-200 dark:border-legal-700 h-64">
          <h4 className="text-xs font-bold text-legal-500 dark:text-legal-400 uppercase tracking-wider mb-2 flex items-center gap-1">
            <BarChart2 className="w-4 h-4" /> Registrations per Month
          </h4>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analyticsData.monthlyData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" opacity={0.2} />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} width={30} />
              <Tooltip 
                cursor={{ fill: '#f1f5f9', opacity: 0.1 }}
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Bar dataKey={t('cases')} fill="#d4af37" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
