import React from "react";
import { useGetMetrics, useGetMonthlyTrends, useGetRevenueByGroup } from "@workspace/api-client-react";
import { motion, AnimatePresence } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from "recharts";

export function OverviewView() {
  const { data: metrics, isLoading: loadingMetrics } = useGetMetrics();
  const { data: trends, isLoading: loadingTrends } = useGetMonthlyTrends();
  const { data: groups, isLoading: loadingGroups } = useGetRevenueByGroup();

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  const formatSEK = (val?: number) => val ? new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }).format(val) : "---";
  
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <header>
        <h2 className="text-2xl font-bold text-white tracking-tight">Overview & Revenue</h2>
        <p className="text-sm text-muted-foreground mt-1">Real-time lakehouse aggregation across Bronze and Silver layers.</p>
      </header>

      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <MetricCard title="Total Revenue" value={formatSEK(metrics?.hm_total_revenue_sek)} loading={loadingMetrics} delay={0} />
        <MetricCard title="Total Transactions" value={metrics?.hm_total_transactions?.toLocaleString()} loading={loadingMetrics} delay={0.1} />
        <MetricCard title="Average Price" value={`${metrics?.hm_avg_price_sek?.toFixed(2) || "---"} SEK`} loading={loadingMetrics} delay={0.2} />
        <MetricCard title="Logistics Lead Time" value={`${metrics?.olist_avg_delivery_days?.toFixed(1) || "---"} Days`} loading={loadingMetrics} delay={0.3} />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel p-6 h-[400px] flex flex-col">
          <h3 className="text-sm font-medium text-muted-foreground mb-6 uppercase tracking-wider">Monthly Revenue Trend</h3>
          {loadingTrends ? <SkeletonChart /> : (
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="month" stroke="rgba(255,255,255,0.3)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis 
                    stroke="rgba(255,255,255,0.3)" 
                    fontSize={12} 
                    tickFormatter={(val) => `${(val / 1000000).toFixed(1)}M`}
                    tickLine={false} 
                    axisLine={false}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                    itemStyle={{ color: 'hsl(var(--primary))' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} fillOpacity={1} fill="url(#colorRev)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="glass-panel p-6 h-[400px] flex flex-col">
          <h3 className="text-sm font-medium text-muted-foreground mb-6 uppercase tracking-wider">Revenue by Product Group</h3>
          {loadingGroups ? <SkeletonChart /> : (
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={groups} margin={{ bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis 
                    dataKey="group_name" 
                    stroke="rgba(255,255,255,0.3)" 
                    fontSize={10} 
                    angle={-45} 
                    textAnchor="end"
                    interval={0}
                    tickLine={false} 
                    axisLine={false}
                  />
                  <YAxis 
                    stroke="rgba(255,255,255,0.3)" 
                    fontSize={12} 
                    tickFormatter={(val) => `${(val / 1000000).toFixed(0)}M`}
                    tickLine={false} 
                    axisLine={false}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, loading, delay }: { title: string, value: string | undefined, loading: boolean, delay: number }) {
  return (
    <motion.div 
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay, type: "spring", stiffness: 300, damping: 24 }}
      className="glass-panel p-6 border-t-2 border-t-primary/50 relative overflow-hidden group"
    >
      <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-2">{title}</h3>
      {loading ? (
        <div className="h-8 w-24 bg-white/10 animate-pulse rounded mt-1" />
      ) : (
        <div className="text-3xl font-bold text-white tracking-tight">{value}</div>
      )}
    </motion.div>
  );
}

function SkeletonChart() {
  return (
    <div className="w-full h-full flex items-end gap-2 pb-8">
      {[40, 70, 45, 90, 60, 30, 80].map((h, i) => (
        <div key={i} className="flex-1 bg-white/5 animate-pulse rounded-t-sm" style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}