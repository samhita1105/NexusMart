import React, { useState } from "react";
import { useGetSalesByChannel, useGetTopArticles } from "@workspace/api-client-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

export function CatalogView() {
  const { data: channels, isLoading: loadingChannels } = useGetSalesByChannel();
  const { data: articles, isLoading: loadingArticles } = useGetTopArticles();
  
  const [search, setSearch] = useState("");

  const filteredArticles = articles?.filter(a => 
    String(a.article_id || "").toLowerCase().includes(search.toLowerCase()) || 
    String(a.product_group || "").toLowerCase().includes(search.toLowerCase())
  );

  const COLORS = ['hsl(var(--primary))', '#3B82F6', '#8B5CF6', '#10B981'];

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header>
        <h2 className="text-2xl font-bold text-white tracking-tight">Catalog & Channels</h2>
        <p className="text-sm text-muted-foreground mt-1">Deep dive into article performance and channel distribution.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-panel p-6 h-[450px] flex flex-col lg:col-span-1">
          <h3 className="text-sm font-medium text-muted-foreground mb-6 uppercase tracking-wider">Revenue by Channel</h3>
          {loadingChannels ? <div className="flex-1 animate-pulse bg-white/5 rounded-full aspect-square m-8" /> : (
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={channels}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="revenue"
                    nameKey="channel_name"
                  >
                    {channels?.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                    formatter={(value: number) => new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }).format(value)}
                  />
                  <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '12px', color: 'rgba(255,255,255,0.7)' }}/>
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="glass-panel p-6 h-[600px] flex flex-col lg:col-span-2">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Top 20 Best-Selling Articles</h3>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search articles..." 
                className="pl-9 bg-black/20 border-white/10 text-white placeholder:text-muted-foreground focus-visible:ring-primary h-9 text-sm"
              />
            </div>
          </div>
          
          <div className="flex-1 overflow-auto pr-2 custom-scrollbar">
            {loadingArticles ? (
              <div className="space-y-3">
                {[...Array(10)].map((_, i) => (
                  <div key={i} className="h-12 bg-white/5 animate-pulse rounded-md" />
                ))}
              </div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground uppercase bg-black/40 sticky top-0 backdrop-blur-md z-10">
                  <tr>
                    <th className="px-4 py-3 rounded-tl-md font-medium">Article ID</th>
                    <th className="px-4 py-3 font-medium">Product Group</th>
                    <th className="px-4 py-3 font-medium">Index Name</th>
                    <th className="px-4 py-3 font-medium text-right">Revenue</th>
                    <th className="px-4 py-3 rounded-tr-md font-medium text-right">Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredArticles?.map((article) => (
                    <tr key={article.article_id} className="hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3 font-mono text-primary/90">{article.article_id}</td>
                      <td className="px-4 py-3 text-white/90">{article.product_group}</td>
                      <td className="px-4 py-3 text-white/70">{article.index_name}</td>
                      <td className="px-4 py-3 text-right font-medium">
                        {new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }).format(article.revenue)}
                      </td>
                      <td className="px-4 py-3 text-right text-white/70">
                        {article.sales_count.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {filteredArticles?.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                        No articles found matching "{search}"
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}