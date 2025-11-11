import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Lightbulb, FileText, HelpCircle, Play, X, Sparkles, TrendingUp } from 'lucide-react';

const impactColors = {
  high: 'bg-red-100 text-red-800 border-red-200',
  medium: 'bg-amber-100 text-amber-800 border-amber-200',
  low: 'bg-blue-100 text-blue-800 border-blue-200'
};

export default function OpportunityCard({ opportunity, onStatusChange, onGenerateSuggestion, isGenerating }) {
  const impactScore = opportunity.metrics?.impactScore;
  const impactPercentage = impactScore ? (impactScore * 100).toFixed(0) : null;

  return (
    <Card className="shadow-lg border-slate-200 hover:shadow-xl transition-all">
      <CardHeader className="border-b border-slate-100">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2 flex-wrap">
              <Badge 
                variant="outline" 
                className={`${impactColors[opportunity.impact]} border font-medium`}
              >
                {opportunity.impact.toUpperCase()} IMPACT
              </Badge>
              <Badge variant="outline" className="bg-slate-100 text-slate-700">
                {opportunity.type === 'query' ? 'Query' : 'Page'}
              </Badge>
              {impactPercentage && (
                <Badge variant="outline" className="bg-gradient-to-r from-purple-50 to-blue-50 text-purple-700 border-purple-200">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  {impactPercentage}% score
                </Badge>
              )}
            </div>
            <CardTitle className="text-xl font-bold text-slate-900">{opportunity.item}</CardTitle>
            <p className="text-slate-600 mt-2">{opportunity.reason}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="p-3 bg-blue-50 rounded-lg">
            <p className="text-xs text-slate-600 mb-1">Clicks</p>
            <p className="text-lg font-bold text-blue-900">{opportunity.metrics?.clicks || 0}</p>
          </div>
          <div className="p-3 bg-purple-50 rounded-lg">
            <p className="text-xs text-slate-600 mb-1">Impressions</p>
            <p className="text-lg font-bold text-purple-900">{opportunity.metrics?.impressions || 0}</p>
          </div>
          <div className="p-3 bg-green-50 rounded-lg">
            <p className="text-xs text-slate-600 mb-1">CTR</p>
            <p className="text-lg font-bold text-green-900">
              {((opportunity.metrics?.ctr || 0) * 100).toFixed(1)}%
            </p>
          </div>
          <div className="p-3 bg-orange-50 rounded-lg">
            <p className="text-xs text-slate-600 mb-1">Position</p>
            <p className="text-lg font-bold text-orange-900">
              {opportunity.metrics?.position?.toFixed(1) || 'N/A'}
            </p>
          </div>
        </div>

        {opportunity.action && (
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-200">
            <p className="text-sm font-medium text-slate-900 mb-1">💡 Suggested Action</p>
            <p className="text-sm text-slate-700">{opportunity.action}</p>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onGenerateSuggestion(opportunity, 'title')}
            disabled={isGenerating}
            className="hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300"
          >
            {isGenerating ? (
              <Sparkles className="w-4 h-4 mr-2 animate-pulse" />
            ) : (
              <Lightbulb className="w-4 h-4 mr-2" />
            )}
            Suggest Title
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onGenerateSuggestion(opportunity, 'meta')}
            disabled={isGenerating}
            className="hover:bg-purple-50 hover:text-purple-700 hover:border-purple-300"
          >
            <FileText className="w-4 h-4 mr-2" />
            Suggest Meta
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onGenerateSuggestion(opportunity, 'faq')}
            disabled={isGenerating}
            className="hover:bg-green-50 hover:text-green-700 hover:border-green-300"
          >
            <HelpCircle className="w-4 h-4 mr-2" />
            Generate FAQs
          </Button>
          <div className="ml-auto flex gap-2">
            <Button
              size="sm"
              onClick={() => onStatusChange(opportunity.id, 'in_progress')}
              className="bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700"
            >
              <Play className="w-4 h-4 mr-2" />
              Start
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onStatusChange(opportunity.id, 'dismissed')}
              className="hover:bg-red-50 hover:text-red-700 hover:border-red-300"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}