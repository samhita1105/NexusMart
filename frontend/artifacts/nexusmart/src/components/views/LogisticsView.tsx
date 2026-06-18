import React from "react";
import { useGetDeliveryByState, useGetGeolocation } from "@workspace/api-client-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

export function LogisticsView() {
  const { data: delivery, isLoading: loadingDelivery } = useGetDeliveryByState();
  const { data: geo, isLoading: loadingGeo } = useGetGeolocation();

  // Sort delivery fastest to slowest
  const sortedDelivery = delivery ? [...delivery].sort((a, b) => a.avg_delivery_days - b.avg_delivery_days) : [];

  const getBarColor = (days: number) => {
    if (days < 10) return "hsl(var(--success))";
    if (days <= 15) return "#F59E0B"; // orange
    return "hsl(var(--danger))";
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header>
        <h2 className="text-2xl font-bold text-white tracking-tight">Logistics & Geography</h2>
        <p className="text-sm text-muted-foreground mt-1">Olist delivery network performance and customer density mapping.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel p-6 h-[600px] flex flex-col">
          <h3 className="text-sm font-medium text-muted-foreground mb-6 uppercase tracking-wider">Logistics Performance by State</h3>
          {loadingDelivery ? <div className="flex-1 bg-white/5 animate-pulse rounded-md" /> : (
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sortedDelivery} layout="vertical" margin={{ left: 20 }}>
                  <XAxis type="number" stroke="rgba(255,255,255,0.3)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis 
                    dataKey="state" 
                    type="category" 
                    stroke="rgba(255,255,255,0.5)" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    width={40}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    formatter={(val: number) => [`${val.toFixed(1)} Days`, 'Lead Time']}
                  />
                  <Bar dataKey="avg_delivery_days" radius={[0, 4, 4, 0]} barSize={16}>
                    {sortedDelivery.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={getBarColor(entry.avg_delivery_days)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="glass-panel p-6 h-[600px] flex flex-col">
          <h3 className="text-sm font-medium text-muted-foreground mb-6 uppercase tracking-wider">Customer Distribution (Brazil)</h3>
          <div className="flex-1 bg-black/40 rounded-lg border border-white/5 overflow-hidden relative flex items-center justify-center p-4">
             {loadingGeo ? (
               <div className="absolute inset-0 bg-white/5 animate-pulse" />
             ) : (
               <BrazilSVGMap points={geo || []} />
             )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Simple bounding box mapping for Brazil: approx Lat: -34 to 5, Lng: -74 to -34
function BrazilSVGMap({ points }: { points: {lat: number, lng: number}[] }) {
  // Approximate projection
  const minLng = -74;
  const maxLng = -34;
  const minLat = -34;
  const maxLat = 5;
  
  const mapPoint = (lat: number, lng: number) => {
    // 0 to 100 percentages
    const x = ((lng - minLng) / (maxLng - minLng)) * 100;
    const y = 100 - (((lat - minLat) / (maxLat - minLat)) * 100);
    return { x, y };
  };

  return (
    <div className="w-full h-full relative" style={{ aspectRatio: '1/1', maxHeight: '100%' }}>
      {/* Super rough SVG path for Brazil outline for aesthetic context */}
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full opacity-20 pointer-events-none drop-shadow-lg">
         <path d="M 30,10 L 40,5 L 60,10 L 80,30 L 90,50 L 70,80 L 50,90 L 30,80 L 15,60 L 10,40 Z" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.5)" strokeWidth="0.5" />
      </svg>
      
      {/* Points */}
      {points.map((p, i) => {
        const { x, y } = mapPoint(p.lat, p.lng);
        // Only render if within rough bounds
        if (x < 0 || x > 100 || y < 0 || y > 100) return null;
        return (
          <div 
            key={i} 
            className="absolute w-1 h-1 bg-primary rounded-full mix-blend-screen opacity-60"
            style={{ 
              left: `${x}%`, 
              top: `${y}%`,
              boxShadow: '0 0 4px hsl(var(--primary))',
              transform: 'translate(-50%, -50%)'
            }}
          />
        )
      })}
    </div>
  );
}