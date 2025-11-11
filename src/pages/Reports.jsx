import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, Sparkles, Calendar, Plus } from "lucide-react";
import { format } from "date-fns";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

export default function Reports() {
  const [selectedSite, setSelectedSite] = useState(null);
  const [dateRange, setDateRange] = useState("30");
  const [isGenerating, setIsGenerating] = useState(false);
  const [expandedReport, setExpandedReport] = useState(null);

  const queryClient = useQueryClient();

  const { data: sites, isLoading: sitesLoading } = useQuery({
    queryKey: ['sites'],
    queryFn: () => base44.entities.Site.list(),
    initialData: [],
  });

  const { data: reports, isLoading: reportsLoading } = useQuery({
    queryKey: ['reports', selectedSite],
    queryFn: async () => {
      if (!selectedSite) return [];
      return base44.entities.Report.filter({ site_id: selectedSite }, '-created_date');
    },
    enabled: !!selectedSite,
    initialData: [],
  });

  useEffect(() => {
    if (sites.length > 0 && !selectedSite) {
      setSelectedSite(sites[0].id);
    }
  }, [sites, selectedSite]);

  const generateReportMutation = useMutation({
    mutationFn: async () => {
      setIsGenerating(true);
      
      const result = await base44.functions.generate_report({
        siteId: selectedSite,
        dateRange: parseInt(dateRange)
      });

      if (!result.success) {
        throw new Error(result.error || 'Failed to generate report');
      }

      return result;
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries(['reports']);
      setIsGenerating(false);
      setExpandedReport(result.report.id);
      toast.success(`✅ Reporte generado en ${(result.latencyMs / 1000).toFixed(1)}s!`);
    },
    onError: (error) => {
      setIsGenerating(false);
      toast.error(`Error al generar reporte: ${error.message}`);
    }
  });

  if (sitesLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-slate-200 rounded w-48" />
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 bg-slate-200 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
              <FileText className="w-8 h-8 text-green-600" />
              AI SEO Reports
            </h1>
            <p className="text-slate-600 mt-1">Comprehensive AI-generated SEO analysis and insights</p>
          </div>
          <div className="flex gap-3 items-center">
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
            <Button 
              onClick={() => generateReportMutation.mutate()}
              disabled={isGenerating || !selectedSite}
              className="bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 shadow-lg"
            >
              {isGenerating ? (
                <>
                  <Sparkles className="w-4 h-4 mr-2 animate-pulse" />
                  Generating...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Generate Report
                </>
              )}
            </Button>
          </div>
        </div>

        {isGenerating && (
          <Card className="shadow-lg border-blue-300 bg-gradient-to-r from-blue-50 to-purple-50">
            <CardContent className="py-12 text-center">
              <Sparkles className="w-16 h-16 mx-auto text-blue-600 mb-4 animate-pulse" />
              <h3 className="text-xl font-semibold text-slate-900 mb-2">Generating AI Report...</h3>
              <p className="text-slate-600 max-w-md mx-auto">
                Analyzing GSC data, calculating KPIs, identifying opportunities, and creating your custom report
              </p>
              <div className="mt-6 flex justify-center gap-2">
                <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-green-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </CardContent>
          </Card>
        )}

        {reportsLoading ? (
          <div className="space-y-4">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="h-48 bg-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : reports.length === 0 ? (
          <Card className="shadow-lg border-slate-200">
            <CardContent className="py-16 text-center">
              <FileText className="w-20 h-20 mx-auto text-slate-300 mb-4" />
              <h3 className="text-xl font-semibold text-slate-700 mb-2">No reports yet</h3>
              <p className="text-slate-500 max-w-md mx-auto mb-6">
                Generate your first AI-powered SEO report to get comprehensive insights and recommendations based on your imported GSC data
              </p>
              <Button 
                onClick={() => generateReportMutation.mutate()}
                disabled={isGenerating || !selectedSite}
                className="bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Generate First Report
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {reports.map((report) => (
              <Card 
                key={report.id} 
                className="shadow-lg border-slate-200 hover:shadow-xl transition-shadow"
              >
                <CardHeader className="border-b border-slate-100">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg font-semibold flex items-center gap-2">
                        <FileText className="w-5 h-5 text-green-600" />
                        {report.period_label}
                      </CardTitle>
                      <div className="flex items-center gap-2 mt-2 text-sm text-slate-600">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(report.created_date), 'MMM d, yyyy • h:mm a')}
                      </div>
                    </div>
                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                      <Sparkles className="w-3 h-3 mr-1" />
                      AI Generated
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-6">
                  {expandedReport === report.id ? (
                    <div>
                      <ReactMarkdown 
                        className="prose prose-slate max-w-none mb-6"
                        components={{
                          h1: ({ children }) => <h1 className="text-2xl font-bold mb-4 text-slate-900">{children}</h1>,
                          h2: ({ children }) => <h2 className="text-xl font-semibold mb-3 mt-6 text-slate-900">{children}</h2>,
                          h3: ({ children }) => <h3 className="text-lg font-semibold mb-2 mt-4 text-slate-900">{children}</h3>,
                          p: ({ children }) => <p className="mb-3 text-slate-700 leading-relaxed">{children}</p>,
                          ul: ({ children }) => <ul className="list-disc list-inside mb-4 space-y-1 text-slate-700">{children}</ul>,
                          ol: ({ children }) => <ol className="list-decimal list-inside mb-4 space-y-1 text-slate-700">{children}</ol>,
                          strong: ({ children }) => <strong className="font-semibold text-slate-900">{children}</strong>,
                          table: ({ children }) => <table className="min-w-full border-collapse border border-slate-300 my-4">{children}</table>,
                          thead: ({ children }) => <thead className="bg-slate-100">{children}</thead>,
                          tbody: ({ children }) => <tbody>{children}</tbody>,
                          tr: ({ children }) => <tr className="border-b border-slate-200">{children}</tr>,
                          th: ({ children }) => <th className="border border-slate-300 px-4 py-2 text-left font-semibold text-slate-900">{children}</th>,
                          td: ({ children }) => <td className="border border-slate-300 px-4 py-2 text-slate-700">{children}</td>,
                        }}
                      >
                        {report.summary_md}
                      </ReactMarkdown>
                      <Button
                        variant="outline"
                        onClick={() => setExpandedReport(null)}
                        className="mt-4"
                      >
                        Show Less
                      </Button>
                    </div>
                  ) : (
                    <div>
                      <p className="text-slate-700 mb-4 line-clamp-3">
                        {report.summary_md.split('\n').find(line => line.trim().length > 0)?.replace(/^#+ /, '')}
                      </p>
                      <Button
                        variant="outline"
                        onClick={() => setExpandedReport(report.id)}
                        className="hover:bg-green-50 hover:text-green-700 hover:border-green-300"
                      >
                        Read Full Report
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}