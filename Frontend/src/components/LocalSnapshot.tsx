import { TrendingUp, Droplets, Mountain, AlertTriangle, Thermometer, MapPin } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useSarthiStore } from '@/store/useSarthiStore';

const getAQIColor = (value: number) => {
  if (value <= 50) return 'text-green-600 bg-green-50 border-green-200';
  if (value <= 100) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
  if (value <= 150) return 'text-orange-600 bg-orange-50 border-orange-200';
  if (value <= 200) return 'text-red-600 bg-red-50 border-red-200';
  return 'text-purple-600 bg-purple-50 border-purple-200';
};

const getFloodRiskColor = (level: string) => {
  switch (level) {
    case 'low': return 'text-green-600 bg-green-50 border-green-200';
    case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    case 'high': return 'text-red-600 bg-red-50 border-red-200';
    default: return 'text-gray-600 bg-gray-50 border-gray-200';
  }
};

export const LocalSnapshot = () => {
  const { dataSnapshot, status } = useSarthiStore();

  if (!dataSnapshot) {
    return (
      <Card className="action-card  sm:h-[500px] lg:h-[650px] flex flex-col">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary sm: text-[14px]  lg:text-xl">
            <TrendingUp className="w-5 h-5" />
            Local Environmental Data
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center flex-1">
          {status === 'generating' ? (
            <div className="text-center lg: space-y-4 sm: space-y-2">
              <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto animate-pulse-glow sm: text-[10px] w-12 h-12">
                <TrendingUp className="w-8 h-8 text-primary-foreground" />
              </div>
              <div>
                <h3 className="font-semibold mb-2  lg:text-lg py-2  sm:text-[10px] -mb-1 ">
                  Analyzing environmental data...
                </h3>
                <p className="text-muted-foreground sm: text-[10px] lg: text-[12px]">
                  Gathering local climate information and creating insights
                </p>
              </div>
              <Progress value={70} className="w-full max-w-xs mx-auto h-2 "  />
            </div>
          ) : (
            <div className="text-center sm: text-[14px]">
              <MapPin className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">
                Generate your plan to see local environmental data
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <TooltipProvider>
      <Card className="action-card h-[250px] sm:h-[300px] lg:h-[700px] flex flex-col">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <TrendingUp className="w-5 h-5" />
            Local Environmental Data
          </CardTitle>
          {dataSnapshot.location && (
            <p className="text-sm text-muted-foreground">
              📍 {dataSnapshot.location.city}, {dataSnapshot.location.state}
            </p>
          )}
        </CardHeader>

        <CardContent className="space-y-4 flex-1">
          {status === 'generating' ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto animate-pulse-glow">
                  <TrendingUp className="w-8 h-8 text-primary-foreground" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-2">
                    Analyzing environmental data...
                  </h3>
                  <p className="text-muted-foreground">
                    Gathering local climate information and creating insights
                  </p>
                </div>
                <Progress value={70} className="w-full max-w-xs mx-auto h-2" />
              </div>
            </div>
          ) : (
            <>
              {/* Air Quality Index */}
              {dataSnapshot.aqi && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Air Quality Index</span>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge className={getAQIColor(dataSnapshot.aqi.value)}>
                          {dataSnapshot.aqi.value} AQI
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent>
                        <div className="text-xs">
                          <p>Category: {dataSnapshot.aqi.category}</p>
                          <p>Source: {dataSnapshot.aqi.source}</p>
                          <p>Updated: {new Date(dataSnapshot.aqi.timestamp).toLocaleTimeString()}</p>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Category: {dataSnapshot.aqi.category}
                  </div>
                </div>
              )}

              {/* Temperature */}
              {dataSnapshot.temperature && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Thermometer className="w-4 h-4 text-orange-500" />
                    <span className="text-sm font-medium">Temperature</span>
                  </div>
                  <span className="text-sm font-semibold">
                    {dataSnapshot.temperature.current}{dataSnapshot.temperature.unit}
                  </span>
                </div>
              )}

              {/* Rainfall */}
              {dataSnapshot.rainfall && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Droplets className="w-4 h-4 text-blue-500" />
                      <span className="text-sm font-medium">Rainfall (7 days)</span>
                    </div>
                    <span className="text-sm font-semibold">
                      {dataSnapshot.rainfall.last7Days} {dataSnapshot.rainfall.unit}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Source: {dataSnapshot.rainfall.source}
                  </div>
                </div>
              )}

              {/* Elevation */}
              {dataSnapshot.elevation && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Mountain className="w-4 h-4 text-green-500" />
                    <span className="text-sm font-medium">Elevation</span>
                  </div>
                  <span className="text-sm font-semibold">
                    {dataSnapshot.elevation.value} {dataSnapshot.elevation.unit}
                  </span>
                </div>
              )}

              {/* Flood Risk */}
              {dataSnapshot.floodRisk && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-yellow-500" />
                      <span className="text-sm font-medium">Flood Risk</span>
                    </div>
                    <Badge className={getFloodRiskColor(dataSnapshot.floodRisk.level)}>
                      {dataSnapshot.floodRisk.level.toUpperCase()}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Source: {dataSnapshot.floodRisk.source}
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
        
        {/* Data Freshness Footer */}
        {status !== 'generating' && (
          <div className="px-6 pb-6">
            <div className="pt-2 border-t border-border/50">
              <p className="text-xs text-muted-foreground text-center">
                Data updated in real-time from official sources
              </p>
            </div>
          </div>
        )}
      </Card>
    </TooltipProvider>
  );
};