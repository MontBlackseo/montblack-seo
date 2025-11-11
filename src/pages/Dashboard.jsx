import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MousePointer, Eye, Percent, MapPin, RefreshCw, Calendar } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import KPICard from "@/components/dashboard/KPICard";
import TopQueriesTable from "@/components/dashboard/TopQueriesTable";
import TopPagesTable from "@/components/dashboard/TopPagesTable";

const generateMockKPIs = (daysBack = 30) => {
  const dates = [];
  for (let i = daysBack - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    dates.push(date.toISOString().split('T')[0]);
  }

  const chartData = dates.map((date, idx) => ({
    date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    clicks: 1200 + Math.floor(Math.random() * 400) + idx * 10,
    impressions: 15000 + Math.floor(Math.random() * 5000) + idx * 100,
    ctr: 0.06 + Math.random() * 0.02,
    position: 8 + Math.random() * 4 - idx * 0.05
  }));

  return {
    period: `Last ${daysBack} days`,
    metrics: {
      clicks: 38500,
      clicks_change: 12.5,
      impressions: 520000,
      impressions_change: 8.3,
      ctr: 0.074,
      ctr_change: 3.2,
      position: 7.2,
      position_change: -4.1
    },
    chart_data: chartData,
    top_queries: [
      { query: 'best yoga mat 2025', clicks: 2850, impressions: 38000, ctr: 0.075, position: 4.2 },
      { query: 'yoga mat for beginners', clicks: 2150, impressions: 32000, ctr: 0.067, position: 5.8 },
      { query: 'non slip yoga mat', clicks: 1890, impressions: 28500, ctr: 0.066, position: 6.1 },
      { query: 'thick yoga mat', clicks: 1620, impressions: 24000, ctr: 0.068, position: 7.3 },
      { query: 'eco friendly yoga mat', clicks: 1480, impressions: 22000, ctr: 0.067, position: 8.2 }
    ],
    top_pages: [
      { url: 'https://example.com/best-yoga-mats', clicks: 3200, impressions: 42000, ctr: 0.076, position: 3.8 },
      { url: 'https://example.com/running-shoes-guide', clicks: 2950, impressions: 39000, ctr: 0.076, position: 4.5 },
      { url: 'https://example.com/protein-powder-review', clicks: 2580, impressions: 35000, ctr: 0.074, position: 5.2 },
      { url: 'https://example.com/workout-clothes', clicks: 2180, impressions: 31000, ctr: 0.070, position: 6.8 },
      { url: 'https://example.com/fitness-accessories', clicks: 1920, impressions: 27000, ctr: 0.071, position: 7.5 }
    ]
  };
};

export default function Dashboard() {
  const [selectedSite, setSelectedSite] = useState(null);
  const [dateRange, setDateRange] = useState("30");
  const [kpiData, setKpiData] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: sites, isLoading: sitesLoading } = useQuery({
    queryKey: ['sites'],
    queryFn: () => base44.entities.Site.list(),
    initialData: [],
  });

  useEffect(() => {
    if (sites.length > 0 && !selectedSite) {
      setSelectedSite(sites[0].id);
    }
  }, [sites, selectedSite]);

  useEffect(() => {
    if (selectedSite) {
      loadKPIs();
    }
  }, [selectedSite, dateRange]);

  const loadKPIs = async () => {
    const daysBack = parseInt(dateRange);
    const mockData = generateMockKPIs(daysBack);
    setKpiData(mockData);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadKPIs();
    setTimeout(() => setIsRefreshing(false), 800);
  };

  if (sitesLoading || !kpiData) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-slate-200 rounded w-48" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-slate-200 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">SEO Dashboard</h1>
            <p className="text-slate-600 mt-1">Performance overview</p>
          </div>
          <div className="flex gap-3 items-center">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-600" />
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Date Range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="28">Last 28 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 90 days</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button 
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <KPICard
            title="Total Clicks"
            value={kpiData.metrics.clicks.toLocaleString()}
            change={kpiData.metrics.clicks_change}
            icon={MousePointer}
            color="blue"
          />
          <KPICard
            title="Impressions"
            value={kpiData.metrics.impressions.toLocaleString()}
            change={kpiData.metrics.impressions_change}
            icon={Eye}
            color="purple"
          />
          <KPICard
            title="Avg CTR"
            value={`${(kpiData.metrics.ctr * 100).toFixed(2)}%`}
            change={kpiData.metrics.ctr_change}
            icon={Percent}
            color="green"
          />
          <KPICard
            title="Avg Position"
            value={kpiData.metrics.position.toFixed(1)}
            change={-kpiData.metrics.position_change}
            icon={MapPin}
            color="orange"
            inverse
          />
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="shadow-lg border-slate-200">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-lg font-semibold">Clicks & Impressions Trend</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={kpiData.chart_data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis 
                    dataKey="date" 
                    stroke="#64748b"
                    style={{ fontSize: '12px' }}
                  />
                  <YAxis 
                    stroke="#64748b"
                    style={{ fontSize: '12px' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="clicks" 
                    stroke="#3b82f6" 
                    strokeWidth={2}
                    dot={{ fill: '#3b82f6', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="impressions" 
                    stroke="#a855f7" 
                    strokeWidth={2}
                    dot={{ fill: '#a855f7', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-slate-200">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-lg font-semibold">CTR & Position Trend</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={kpiData.chart_data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis 
                    dataKey="date" 
                    stroke="#64748b"
                    style={{ fontSize: '12px' }}
                  />
                  <YAxis 
                    yAxisId="left"
                    stroke="#64748b"
                    style={{ fontSize: '12px' }}
                  />
                  <YAxis 
                    yAxisId="right"
                    orientation="right"
                    stroke="#64748b"
                    style={{ fontSize: '12px' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                  />
                  <Legend />
                  <Line 
                    yAxisId="left"
                    type="monotone" 
                    dataKey="ctr" 
                    stroke="#10b981" 
                    strokeWidth={2}
                    dot={{ fill: '#10b981', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                  <Line 
                    yAxisId="right"
                    type="monotone" 
                    dataKey="position" 
                    stroke="#f59e0b" 
                    strokeWidth={2}
                    dot={{ fill: '#f59e0b', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <TopQueriesTable queries={kpiData.top_queries} />
          <TopPagesTable pages={kpiData.top_pages} />
        </div>
      </div>
    </div>
  );
}