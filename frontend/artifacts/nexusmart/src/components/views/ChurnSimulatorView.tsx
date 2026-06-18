import React, { useState, useEffect } from "react";
import { usePredictChurn } from "@workspace/api-client-react";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export function ChurnSimulatorView() {
  const [params, setParams] = useState({
    purchase_frequency: 5,
    avg_monetary_value: 150,
    customer_age: 35,
    active_club_member: true,
    fashion_news_subscriber: true
  });

  const predictMutation = usePredictChurn();

  // Debounced prediction
  useEffect(() => {
    const timer = setTimeout(() => {
      predictMutation.mutate({ data: params });
    }, 300);
    return () => clearTimeout(timer);
  }, [params]); // omit predictMutation to avoid loops

  const churnProb = predictMutation.data?.churn_probability || 0;
  const isLoading = predictMutation.isPending;

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header>
        <h2 className="text-2xl font-bold text-white tracking-tight">ML Churn Simulator</h2>
        <p className="text-sm text-muted-foreground mt-1">Interactive logistic regression model predicting customer churn probability.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel p-8 space-y-8">
          <div>
            <div className="flex justify-between mb-3">
              <Label className="text-muted-foreground">Purchase Frequency (last 12m)</Label>
              <span className="text-primary font-mono">{params.purchase_frequency}</span>
            </div>
            <Slider 
              value={[params.purchase_frequency]} 
              min={2} max={50} step={1}
              onValueChange={(val) => setParams(p => ({ ...p, purchase_frequency: val[0] }))}
              className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary"
            />
          </div>

          <div>
            <div className="flex justify-between mb-3">
              <Label className="text-muted-foreground">Average Monetary Value</Label>
              <span className="text-primary font-mono">{params.avg_monetary_value} SEK</span>
            </div>
            <Slider 
              value={[params.avg_monetary_value]} 
              min={10} max={500} step={5}
              onValueChange={(val) => setParams(p => ({ ...p, avg_monetary_value: val[0] }))}
              className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary"
            />
          </div>

          <div>
            <div className="flex justify-between mb-3">
              <Label className="text-muted-foreground">Customer Age</Label>
              <span className="text-primary font-mono">{params.customer_age}</span>
            </div>
            <Slider 
              value={[params.customer_age]} 
              min={16} max={90} step={1}
              onValueChange={(val) => setParams(p => ({ ...p, customer_age: val[0] }))}
              className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary"
            />
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/10">
            <Label className="text-white">Active Club Member</Label>
            <Switch 
              checked={params.active_club_member} 
              onCheckedChange={(checked) => setParams(p => ({ ...p, active_club_member: checked }))} 
            />
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/10">
            <Label className="text-white">Fashion News Subscriber</Label>
            <Switch 
              checked={params.fashion_news_subscriber} 
              onCheckedChange={(checked) => setParams(p => ({ ...p, fashion_news_subscriber: checked }))} 
            />
          </div>
        </div>

        <div className="space-y-6 flex flex-col">
          <div className="glass-panel p-8 flex-1 flex flex-col items-center justify-center relative">
            <CustomGauge value={churnProb * 100} loading={isLoading} />
            <h3 className="mt-8 text-lg font-medium text-white tracking-wide">Churn Probability</h3>
            <p className="text-sm text-muted-foreground text-center mt-2 max-w-[250px]">
              Likelihood this customer will not make another purchase in the next 90 days.
            </p>
          </div>

          <div className="glass-panel p-4 bg-black/60 border-primary/20">
            <p className="text-xs text-center text-primary/80 font-mono">
              Logistic Regression Model | Trained on 31M+ transactions | Test Accuracy: ~72%
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function CustomGauge({ value, loading }: { value: number, loading: boolean }) {
  const radius = 100;
  const strokeWidth = 16;
  const normalizedRadius = radius - strokeWidth * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  // Arc spans 240 degrees (from 150 to 390)
  const arcLength = circumference * (240 / 360);
  const strokeDashoffset = arcLength - (value / 100) * arcLength;

  let color = "hsl(var(--success))";
  if (value > 40) color = "#F59E0B";
  if (value > 70) color = "hsl(var(--danger))";

  return (
    <div className="relative w-64 h-64 flex items-center justify-center">
      <svg
        height={radius * 2}
        width={radius * 2}
        className="transform -rotate-[210deg] absolute inset-0"
      >
        {/* Background Arc */}
        <circle
          stroke="rgba(255,255,255,0.05)"
          fill="transparent"
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeLinecap="round"
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        {/* Foreground Arc */}
        <circle
          stroke={color}
          fill="transparent"
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          r={normalizedRadius}
          cx={radius}
          cy={radius}
          className="transition-all duration-1000 ease-out"
          style={{ filter: `drop-shadow(0 0 8px ${color})` }}
        />
      </svg>
      <div className={`flex flex-col items-center justify-center transition-opacity duration-300 ${loading ? 'opacity-50' : 'opacity-100'}`}>
        <span className="text-5xl font-bold text-white tracking-tighter" style={{ textShadow: `0 0 20px ${color}` }}>
          {value.toFixed(1)}%
        </span>
        <span className="text-sm font-medium mt-1 uppercase tracking-widest" style={{ color }}>
          {value > 70 ? 'High Risk' : value > 40 ? 'Medium Risk' : 'Low Risk'}
        </span>
      </div>
    </div>
  );
}