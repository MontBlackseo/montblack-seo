export default async function generate_report({ siteId, dateRange = 30 }, { base44 }) {
  try {
    const aiCallStart = Date.now();

    // Calculate date ranges
    const currentEndDate = new Date();
    const currentStartDate = new Date();
    currentStartDate.setDate(currentStartDate.getDate() - dateRange);
    
    const previousStartDate = new Date(currentStartDate);
    previousStartDate.setDate(previousStartDate.getDate() - dateRange);
    
    const currentStartStr = currentStartDate.toISOString().split('T')[0];
    const previousStartStr = previousStartDate.toISOString().split('T')[0];
    const previousEndStr = currentStartDate.toISOString().split('T')[0];

    // Fetch all GSC data
    const allPageData = await base44.entities.GSCPageDaily.filter({ site_id: siteId });
    const allQueryData = await base44.entities.GSCQueryDaily.filter({ site_id: siteId });

    // Split into current and previous periods
    const currentPageData = allPageData.filter(row => row.date >= currentStartStr);
    const previousPageData = allPageData.filter(row => row.date >= previousStartStr && row.date < previousEndStr);
    
    const currentQueryData = allQueryData.filter(row => row.date >= currentStartStr);
    const previousQueryData = allQueryData.filter(row => row.date >= previousStartStr && row.date < previousEndStr);

    // Calculate current period KPIs
    const currentKPIs = {
      clicks: 0,
      impressions: 0,
      ctr: 0,
      position: 0,
      totalRecords: 0
    };

    [...currentPageData, ...currentQueryData].forEach(row => {
      currentKPIs.clicks += row.clicks || 0;
      currentKPIs.impressions += row.impressions || 0;
      if (row.ctr) {
        currentKPIs.ctr += row.ctr;
        currentKPIs.totalRecords++;
      }
      if (row.position) {
        currentKPIs.position += row.position;
      }
    });

    currentKPIs.ctr = currentKPIs.totalRecords > 0 ? currentKPIs.ctr / currentKPIs.totalRecords : 0;
    currentKPIs.position = currentKPIs.totalRecords > 0 ? currentKPIs.position / currentKPIs.totalRecords : 0;

    // Calculate previous period KPIs
    const previousKPIs = {
      clicks: 0,
      impressions: 0,
      ctr: 0,
      position: 0,
      totalRecords: 0
    };

    [...previousPageData, ...previousQueryData].forEach(row => {
      previousKPIs.clicks += row.clicks || 0;
      previousKPIs.impressions += row.impressions || 0;
      if (row.ctr) {
        previousKPIs.ctr += row.ctr;
        previousKPIs.totalRecords++;
      }
      if (row.position) {
        previousKPIs.position += row.position;
      }
    });

    previousKPIs.ctr = previousKPIs.totalRecords > 0 ? previousKPIs.ctr / previousKPIs.totalRecords : 0;
    previousKPIs.position = previousKPIs.totalRecords > 0 ? previousKPIs.position / previousKPIs.totalRecords : 0;

    // Calculate deltas
    const kpiDeltas = {
      clicks: previousKPIs.clicks > 0 ? ((currentKPIs.clicks - previousKPIs.clicks) / previousKPIs.clicks * 100) : 0,
      impressions: previousKPIs.impressions > 0 ? ((currentKPIs.impressions - previousKPIs.impressions) / previousKPIs.impressions * 100) : 0,
      ctr: previousKPIs.ctr > 0 ? ((currentKPIs.ctr - previousKPIs.ctr) / previousKPIs.ctr * 100) : 0,
      position: previousKPIs.position > 0 ? ((previousKPIs.position - currentKPIs.position) / previousKPIs.position * 100) : 0 // Inverse for position
    };

    // Get top 5 opportunities
    const allOpportunities = await base44.entities.Opportunity.filter({ 
      site_id: siteId,
      status: 'pending'
    });
    
    const topOpportunities = allOpportunities
      .sort((a, b) => (b.metrics?.impactScore || 0) - (a.metrics?.impactScore || 0))
      .slice(0, 5);

    // Prepare context for AI
    const reportContext = {
      periodLabel: `Last ${dateRange} days`,
      dateRange: {
        current: { start: currentStartStr, end: currentEndDate.toISOString().split('T')[0] },
        previous: { start: previousStartStr, end: previousEndStr }
      },
      kpis: {
        current: {
          clicks: Math.round(currentKPIs.clicks),
          impressions: Math.round(currentKPIs.impressions),
          ctr: (currentKPIs.ctr * 100).toFixed(2),
          position: currentKPIs.position.toFixed(1)
        },
        previous: {
          clicks: Math.round(previousKPIs.clicks),
          impressions: Math.round(previousKPIs.impressions),
          ctr: (previousKPIs.ctr * 100).toFixed(2),
          position: previousKPIs.position.toFixed(1)
        },
        deltas: {
          clicks: kpiDeltas.clicks.toFixed(1),
          impressions: kpiDeltas.impressions.toFixed(1),
          ctr: kpiDeltas.ctr.toFixed(1),
          position: kpiDeltas.position.toFixed(1)
        }
      },
      topOpportunities: topOpportunities.map(opp => ({
        type: opp.type,
        item: opp.item,
        reason: opp.reason,
        action: opp.action,
        impact: opp.impact,
        impactScore: opp.metrics?.impactScore ? (opp.metrics.impactScore * 100).toFixed(0) : null,
        metrics: {
          clicks: opp.metrics?.clicks || 0,
          impressions: opp.metrics?.impressions || 0,
          ctr: ((opp.metrics?.ctr || 0) * 100).toFixed(1),
          position: opp.metrics?.position?.toFixed(1) || 'N/A'
        }
      }))
    };

    // Generate AI report using InvokeLLM
    const aiPrompt = `You are an expert SEO analyst. Generate a comprehensive weekly SEO report based on the following data:

**Period:** ${reportContext.periodLabel}

**KPIs Comparison (Current vs Previous Period):**
- Clicks: ${reportContext.kpis.current.clicks} (${reportContext.kpis.deltas.clicks}% change)
- Impressions: ${reportContext.kpis.current.impressions} (${reportContext.kpis.deltas.impressions}% change)
- CTR: ${reportContext.kpis.current.ctr}% (${reportContext.kpis.deltas.ctr}% change)
- Avg Position: ${reportContext.kpis.current.position} (${reportContext.kpis.deltas.position}% change)

**Top 5 Quick Win Opportunities:**
${reportContext.topOpportunities.map((opp, idx) => `
${idx + 1}. **${opp.item}** (${opp.type}, ${opp.impact} impact, ${opp.impactScore}% score)
   - Reason: ${opp.reason}
   - Action: ${opp.action}
   - Metrics: ${opp.metrics.clicks} clicks, ${opp.metrics.impressions} impressions, ${opp.metrics.ctr}% CTR, position ${opp.metrics.position}
`).join('\n')}

Generate a report with the following structure in Markdown format:

# SEO Performance Report - ${reportContext.periodLabel}

## 📊 Executive Summary
[Write a brief 2-3 sentence executive summary highlighting the most important findings and trends]

## 🎯 Key Performance Indicators
[Analyze the KPIs changes and what they mean for the business. Be specific about wins and areas of concern.]

## 🚀 Top 5 Quick Wins
[For each opportunity, explain why it's important and the expected impact if implemented]

## 📅 Weekly Action Plan
Create a prioritized weekly plan with 5-7 specific tasks. For each task include:
- Task description
- Estimated effort (1-3 hours, 4-8 hours, or 1-2 days)
- Expected impact (High/Medium/Low)
- Priority (P0/P1/P2)

Format as a table:
| Priority | Task | Effort | Impact |
|----------|------|--------|--------|

## 💡 Strategic Recommendations
[Provide 3-4 strategic recommendations for long-term SEO improvement]

Make the report actionable, data-driven, and professional. Use emojis sparingly for visual appeal.`;

    const aiResponse = await base44.integrations.Core.InvokeLLM({
      prompt: aiPrompt,
      add_context_from_internet: false
    });

    const aiCallEnd = Date.now();
    const latencyMs = aiCallEnd - aiCallStart;

    // Save AI call telemetry
    await base44.entities.AICall.create({
      site_id: siteId,
      task: 'generate_report',
      model: 'gpt-4o',
      latency_ms: latencyMs,
      input_tokens: Math.ceil(aiPrompt.length / 4), // Rough estimate
      output_tokens: Math.ceil(aiResponse.length / 4), // Rough estimate
      ok: true
    });

    // Save report to database
    const report = await base44.entities.Report.create({
      site_id: siteId,
      period_label: reportContext.periodLabel,
      summary_md: aiResponse,
      payload_json: reportContext
    });

    return {
      success: true,
      report: report,
      latencyMs: latencyMs
    };

  } catch (error) {
    // Save failed AI call telemetry
    await base44.entities.AICall.create({
      site_id: siteId,
      task: 'generate_report',
      model: 'gpt-4o',
      latency_ms: Date.now() - aiCallStart,
      input_tokens: 0,
      output_tokens: 0,
      ok: false
    });

    return {
      success: false,
      error: error.message
    };
  }
}