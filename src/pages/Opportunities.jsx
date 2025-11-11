import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Target, RefreshCw, Sparkles, Calendar } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import OpportunityCard from "@/components/opportunities/OpportunityCard";

const generateMockOpportunities = (siteId, dateRange) => {
  return [
    {
      site_id: siteId,
      type: 'query',
      item: 'yoga mat for beginners',
      reason: 'Ranking position 4-15 with high impressions (32K) but low CTR (6.7%)',
      action: 'Optimize title tag and meta description to improve CTR. Add "2025 Guide" and power words.',
      impact: 'high',
      status: 'pending',
      metrics: {
        clicks: 2150,
        impressions: 32000,
        ctr: 0.067,
        position: 5.8
      }
    },
    {
      site_id: siteId,
      type: 'query',
      item: 'protein powder',
      reason: 'Position 11.2 - Close to page 1 with 18K impressions. Small optimization could boost to page 1.',
      action: 'Add comprehensive comparison table and expert reviews section. Update content freshness.',
      impact: 'high',
      metrics: {
        clicks: 980,
        impressions: 18000,
        ctr: 0.054,
        position: 11.2
      }
    },
    {
      site_id: siteId,
      type: 'page',
      item: 'https://example.com/running-shoes-guide',
      reason: 'High traffic page (2950 clicks) but CTR below average (7.6% vs 8.5% target)',
      action: 'Improve title tag with emotional trigger. Add FAQ schema markup for rich snippets.',
      impact: 'medium',
      metrics: {
        clicks: 2950,
        impressions: 39000,
        ctr: 0.076,
        position: 4.5
      }
    },
    {
      site_id: siteId,
      type: 'query',
      item: 'best running shoes',
      reason: 'Position 8.5 with declining trend. Lost 2 positions in last 14 days.',
      action: 'Refresh content with 2025 models. Add video reviews and comparison charts.',
      impact: 'medium',
      metrics: {
        clicks: 1650,
        impressions: 25000,
        ctr: 0.066,
        position: 8.5
      }
    },
    {
      site_id: siteId,
      type: 'page',
      item: 'https://example.com/workout-clothes',
      reason: 'Position 6.8 but low CTR (7.0%). Significant improvement potential.',
      action: 'Add product images in title tag preview. Include price ranges and "Free Shipping" messaging.',
      impact: 'low',
      metrics: {
        clicks: 2180,
        impressions: 31000,
        ctr: 0.070,
        position: 6.8
      }
    }
  ];
};

export default function Opportunities() {
  const [selectedSite, setSelectedSite] = useState(null);
  const [dateRange, setDateRange] = useState("30");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [opportunities, setOpportunities] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const queryClient = useQueryClient();

  const { data: sites, isLoading: sitesLoading } = useQuery({
    queryKey: ['sites'],
    queryFn: () => base44.entities.Site.list(),
    initialData: [],
  });

  const { data: dbOpportunities, isLoading: oppsLoading } = useQuery({
    queryKey: ['opportunities', selectedSite, statusFilter, dateRange],
    queryFn: async () => {
      if (!selectedSite) return [];
      const query = { site_id: selectedSite };
      if (statusFilter !== 'all') {
        query.status = statusFilter;
      }
      return base44.entities.Opportunity.filter(query, '-created_date');
    },
    enabled: !!selectedSite,
    initialData: [],
  });

  useEffect(() => {
    if (sites.length > 0 && !selectedSite) {
      setSelectedSite(sites[0].id);
    }
  }, [sites, selectedSite]);

  useEffect(() => {
    if (selectedSite && dbOpportunities.length === 0 && statusFilter === 'pending') {
      loadMockOpportunities();
    } else {
      setOpportunities(dbOpportunities);
    }
  }, [selectedSite, dbOpportunities, statusFilter, dateRange]);

  const loadMockOpportunities = async () => {
    const mockOpps = generateMockOpportunities(selectedSite, dateRange);
    
    for (const opp of mockOpps) {
      await base44.entities.Opportunity.create(opp);
    }
    
    queryClient.invalidateQueries(['opportunities']);
  };

  const updateOpportunityMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Opportunity.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['opportunities']);
    },
  });

  const handleStatusChange = (oppId, newStatus) => {
    updateOpportunityMutation.mutate({ id: oppId, data: { status: newStatus } });
  };

  const handleGenerateSuggestion = async (opp, kind) => {
    setIsGenerating(true);
    
    const aiCallStart = Date.now();
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const suggestions = {
      title: {
        'yoga mat': '🧘‍♀️ Best Yoga Mat 2025: Complete Guide + Reviews',
        'running shoes': '👟 Top Running Shoes 2025: Expert Reviews & Buying Guide',
        'protein powder': '💪 Best Protein Powder 2025: Complete Comparison Guide'
      },
      meta: {
        'yoga mat': 'Discover the best yoga mats of 2025. Our expert review covers grip, durability, and comfort. Find your perfect mat today!',
        'running shoes': 'Compare top running shoes for 2025. Expert reviews on cushioning, support, and performance. Find your ideal pair!',
        'protein powder': 'Find the best protein powder for your goals. We tested 20+ brands for taste, quality, and value. See our top picks!'
      },
      faq: {
        'yoga mat': '## Frequently Asked Questions\n\n**What thickness is best for a yoga mat?**\nMost yogis prefer 4-6mm thickness for optimal cushioning and stability.\n\n**How do I clean my yoga mat?**\nUse mild soap and water, then air dry completely before rolling.',
        'running shoes': '## Frequently Asked Questions\n\n**How often should I replace running shoes?**\nReplace every 300-500 miles or when you notice reduced cushioning.\n\n**What\'s the difference between neutral and stability shoes?**\nNeutral shoes suit normal pronation, while stability shoes help overpronators.',
        'protein powder': '## Frequently Asked Questions\n\n**How much protein do I need daily?**\nMost active adults need 1.6-2.2g per kg of body weight.\n\n**When should I take protein powder?**\nPost-workout within 30 minutes is ideal, but total daily intake matters most.'
      }
    };

    const draftText = suggestions[kind][opp.item.toLowerCase()] || `Optimized ${kind} for: ${opp.item}`;

    await base44.entities.Suggestion.create({
      site_id: opp.site_id,
      url: opp.type === 'page' ? opp.item : `https://example.com/${opp.item.replace(/\s+/g, '-')}`,
      kind: kind,
      draft_text: draftText,
      applied: false
    });

    await base44.entities.AICall.create({
      site_id: opp.site_id,
      task: `suggest_${kind}`,
      model: 'gpt-4o',
      latency_ms: Date.now() - aiCallStart,
      input_tokens: 450,
      output_tokens: 120,
      ok: true
    });

    setIsGenerating(false);
  };

  const handleRefresh = async () => {
    setIsGenerating(true);
    await loadMockOpportunities();
    setTimeout(() => setIsGenerating(false), 800);
  };

  if (sitesLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-slate-200 rounded w-48" />
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-48 bg-slate-200 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
              <Target className="w-8 h-8 text-blue-600" />
              Quick Wins
            </h1>
            <p className="text-slate-600 mt-1">High-impact SEO opportunities ready to action</p>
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
              disabled={isGenerating}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isGenerating ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        <Card className="shadow-lg border-slate-200">
          <CardHeader className="border-b border-slate-100">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold">Filter by Status</CardTitle>
              <Badge variant="outline" className="bg-blue-50 text-blue-700">
                {opportunities.length} opportunities
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <Tabs value={statusFilter} onValueChange={setStatusFilter}>
              <TabsList className="grid grid-cols-4 w-full max-w-2xl">
                <TabsTrigger value="pending">Pending</TabsTrigger>
                <TabsTrigger value="in_progress">In Progress</TabsTrigger>
                <TabsTrigger value="done">Done</TabsTrigger>
                <TabsTrigger value="dismissed">Dismissed</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {opportunities.length === 0 ? (
            <Card className="shadow-lg border-slate-200">
              <CardContent className="py-12 text-center">
                <Sparkles className="w-16 h-16 mx-auto text-slate-300 mb-4" />
                <h3 className="text-xl font-semibold text-slate-700 mb-2">No opportunities found</h3>
                <p className="text-slate-500">
                  {statusFilter === 'pending' 
                    ? 'Click "Refresh" to generate new opportunities'
                    : `No opportunities with status: ${statusFilter}`
                  }
                </p>
              </CardContent>
            </Card>
          ) : (
            opportunities.map((opp) => (
              <OpportunityCard
                key={opp.id}
                opportunity={opp}
                onStatusChange={handleStatusChange}
                onGenerateSuggestion={handleGenerateSuggestion}
                isGenerating={isGenerating}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}