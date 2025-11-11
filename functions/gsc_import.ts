export default async function gsc_import({ csvText, siteId, columnMapping, separator, dateRange = 30 }, { base44 }) {
  try {
    // Split CSV into lines
    const lines = csvText.trim().split('\n').filter(line => line.trim());
    
    if (lines.length < 2) {
      return { error: 'CSV file is empty or invalid', rowsInserted: 0, rowsUpdated: 0, rowsSkipped: 0 };
    }

    // Use provided separator or detect it
    const detectedSeparator = separator || (lines[0].includes(';') ? ';' : ',');

    // Parse header row
    const headers = lines[0].split(detectedSeparator).map(h => h.trim().replace(/"/g, '').toLowerCase());
    
    // If no columnMapping provided, auto-detect
    const mapping = columnMapping || {};
    if (!columnMapping) {
      headers.forEach((header, idx) => {
        if (header.includes('date')) mapping[idx] = 'date';
        else if (header.includes('page') || header.includes('url')) mapping[idx] = 'url_or_query';
        else if (header.includes('query')) mapping[idx] = 'url_or_query';
        else if (header.includes('click')) mapping[idx] = 'clicks';
        else if (header.includes('impression')) mapping[idx] = 'impressions';
        else if (header.includes('ctr')) mapping[idx] = 'ctr';
        else if (header.includes('position')) mapping[idx] = 'position';
        else mapping[idx] = 'ignore';
      });
    }

    // Find mapped indices
    const dateIdx = Object.keys(mapping).find(k => mapping[k] === 'date');
    const urlOrQueryIdx = Object.keys(mapping).find(k => mapping[k] === 'url_or_query');
    const clicksIdx = Object.keys(mapping).find(k => mapping[k] === 'clicks');
    const impressionsIdx = Object.keys(mapping).find(k => mapping[k] === 'impressions');
    const ctrIdx = Object.keys(mapping).find(k => mapping[k] === 'ctr');
    const positionIdx = Object.keys(mapping).find(k => mapping[k] === 'position');

    if (dateIdx === undefined || urlOrQueryIdx === undefined) {
      return { error: 'Date and Page/Query columns must be mapped', rowsInserted: 0, rowsUpdated: 0, rowsSkipped: 0 };
    }

    // Detect data type from the url_or_query column name
    const urlOrQueryHeader = headers[urlOrQueryIdx];
    const dataType = urlOrQueryHeader.includes('page') || urlOrQueryHeader.includes('url') ? 'page' : 'query';
    
    let rowsInserted = 0;
    let rowsUpdated = 0;
    let rowsSkipped = 0;
    const entityName = dataType === 'page' ? 'GSCPageDaily' : 'GSCQueryDaily';

    // Collect all records to process
    const recordsToProcess = [];

    // Process each data row
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Parse CSV row (handle quoted values)
      const values = [];
      let current = '';
      let inQuotes = false;
      
      for (let j = 0; j < line.length; j++) {
        const char = line[j];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === detectedSeparator && !inQuotes) {
          values.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      values.push(current.trim());

      // Extract and clean values using mapping
      const date = values[dateIdx]?.replace(/"/g, '').trim();
      const urlOrQuery = values[urlOrQueryIdx]?.replace(/"/g, '').trim();
      
      // Skip row if date or url/query looks invalid
      if (!date || !urlOrQuery || date.toLowerCase() === 'date') {
        rowsSkipped++;
        continue;
      }

      // Parse numeric values safely
      const clicksStr = clicksIdx !== undefined ? values[clicksIdx]?.replace(/"/g, '').trim() || '0' : '0';
      const impressionsStr = impressionsIdx !== undefined ? values[impressionsIdx]?.replace(/"/g, '').trim() || '0' : '0';
      const ctrStr = ctrIdx !== undefined ? values[ctrIdx]?.replace(/"/g, '').replace('%', '').trim() || '0' : '0';
      const positionStr = positionIdx !== undefined ? values[positionIdx]?.replace(/"/g, '').trim() || '0' : '0';

      // Skip if looks like header row
      if (isNaN(parseFloat(clicksStr.replace(',', '')))) {
        rowsSkipped++;
        continue;
      }

      const clicks = parseFloat(clicksStr.replace(',', ''));
      const impressions = parseFloat(impressionsStr.replace(',', ''));
      let ctr = parseFloat(ctrStr.replace(',', ''));
      if (ctrStr.includes('%') || ctr > 1) {
        ctr = ctr / 100;
      }
      const position = parseFloat(positionStr.replace(',', ''));

      if (!date || !urlOrQuery) {
        rowsSkipped++;
        continue;
      }

      const recordData = {
        site_id: siteId,
        date: date,
        clicks: clicks,
        impressions: impressions,
        ctr: ctr,
        position: position,
      };

      if (dataType === 'page') {
        recordData.url = urlOrQuery;
      } else {
        recordData.query = urlOrQuery;
      }

      recordsToProcess.push(recordData);
    }

    // Batch UPSERT logic - check existing records first
    const existingRecordsMap = new Map();
    
    if (recordsToProcess.length > 0) {
      // Get all existing records for this site and dates
      const allExisting = await base44.entities[entityName].filter({ site_id: siteId });
      
      // Create a map for quick lookup
      allExisting.forEach(record => {
        const key = dataType === 'page' 
          ? `${record.date}|${record.url}`
          : `${record.date}|${record.query}`;
        existingRecordsMap.set(key, record);
      });
    }

    // Process each record with UPSERT logic
    for (const recordData of recordsToProcess) {
      const key = dataType === 'page'
        ? `${recordData.date}|${recordData.url}`
        : `${recordData.date}|${recordData.query}`;
      
      const existingRecord = existingRecordsMap.get(key);

      if (existingRecord) {
        // Update existing record
        await base44.entities[entityName].update(existingRecord.id, recordData);
        rowsUpdated++;
      } else {
        // Insert new record
        await base44.entities[entityName].create(recordData);
        rowsInserted++;
      }
    }

    // After import, recalculate opportunities with date range
    await recalculateOpportunities({ siteId, dateRange }, { base44 });

    return { 
      success: true, 
      rowsInserted, 
      rowsUpdated, 
      rowsSkipped, 
      dataType 
    };
  } catch (error) {
    return { 
      error: error.message, 
      rowsInserted: 0, 
      rowsUpdated: 0, 
      rowsSkipped: 0 
    };
  }
}

function computeImpactScore(metrics, type, avgCtr) {
  // Weights for impact scoring
  const IMPRESSIONS_WEIGHT = 0.35;
  const POSITION_WEIGHT = 0.40;
  const CTR_GAP_WEIGHT = 0.25;

  // Normalize impressions (0-1 scale, log scale for better distribution)
  const minImpressions = 500;
  const maxImpressions = 50000;
  const normalizedImpressions = Math.min(1, Math.max(0, 
    Math.log10(metrics.impressions || minImpressions) / Math.log10(maxImpressions)
  ));

  // Normalize position (inverse: position 1 = 1.0, position 15 = 0)
  let normalizedPosition = 0;
  if (type === 'query') {
    // For queries, positions 4-15 are our range
    normalizedPosition = Math.min(1, Math.max(0, (15 - metrics.position) / 11));
  } else {
    // For pages, any position is relevant, weight by proximity to top
    normalizedPosition = Math.min(1, Math.max(0, (20 - metrics.position) / 19));
  }

  // Normalize CTR gap (0-1 scale)
  let normalizedCtrGap = 0;
  if (type === 'page' && avgCtr > 0) {
    const ctrGap = avgCtr - (metrics.ctr || 0);
    // A gap of 0.03 (3%) or more = 1.0
    normalizedCtrGap = Math.min(1, Math.max(0, ctrGap / 0.03));
  } else if (type === 'query') {
    // For queries, consider potential CTR improvement based on position
    // Positions closer to page 1 have higher potential
    const potentialCtr = 0.15 - (metrics.position || 10) * 0.005; // Rough estimate
    const currentCtr = metrics.ctr || 0;
    const gap = Math.max(0, potentialCtr - currentCtr);
    normalizedCtrGap = Math.min(1, gap / 0.05);
  }

  // Compute weighted impact score
  const impactScore = 
    (IMPRESSIONS_WEIGHT * normalizedImpressions) +
    (POSITION_WEIGHT * normalizedPosition) +
    (CTR_GAP_WEIGHT * normalizedCtrGap);

  // Map to impact level
  let impact;
  if (impactScore >= 0.66) {
    impact = 'high';
  } else if (impactScore >= 0.33) {
    impact = 'medium';
  } else {
    impact = 'low';
  }

  return { impactScore, impact };
}

async function recalculateOpportunities({ siteId, dateRange = 30 }, { base44 }) {
  try {
    // Calculate date threshold
    const dateThreshold = new Date();
    dateThreshold.setDate(dateThreshold.getDate() - dateRange);
    const dateThresholdStr = dateThreshold.toISOString().split('T')[0];

    // Get all GSC query data for this site within date range
    const allQueryData = await base44.entities.GSCQueryDaily.filter({ site_id: siteId });
    const allPageData = await base44.entities.GSCPageDaily.filter({ site_id: siteId });

    // Filter by date range
    const queryData = allQueryData.filter(row => row.date >= dateThresholdStr);
    const pageData = allPageData.filter(row => row.date >= dateThresholdStr);

    if (queryData.length === 0 && pageData.length === 0) {
      return;
    }

    // Calculate site average CTR from pages
    let totalCtr = 0;
    let totalPages = 0;
    pageData.forEach(page => {
      if (page.ctr) {
        totalCtr += page.ctr;
        totalPages++;
      }
    });
    const avgCtr = totalPages > 0 ? totalCtr / totalPages : 0.05;

    // Clear existing pending opportunities
    const existingOpps = await base44.entities.Opportunity.filter({ 
      site_id: siteId,
      status: 'pending'
    });
    for (const opp of existingOpps) {
      await base44.entities.Opportunity.delete(opp.id);
    }

    // Find query opportunities: position 4-15, impressions > 500
    const queryOpportunities = [];
    const queryAggregates = {};

    queryData.forEach(row => {
      if (!queryAggregates[row.query]) {
        queryAggregates[row.query] = {
          clicks: 0,
          impressions: 0,
          positions: [],
          ctrs: []
        };
      }
      queryAggregates[row.query].clicks += row.clicks || 0;
      queryAggregates[row.query].impressions += row.impressions || 0;
      if (row.position) queryAggregates[row.query].positions.push(row.position);
      if (row.ctr) queryAggregates[row.query].ctrs.push(row.ctr);
    });

    for (const [query, stats] of Object.entries(queryAggregates)) {
      const avgPosition = stats.positions.length > 0 
        ? stats.positions.reduce((a, b) => a + b, 0) / stats.positions.length 
        : 0;
      const avgCtrQuery = stats.ctrs.length > 0 
        ? stats.ctrs.reduce((a, b) => a + b, 0) / stats.ctrs.length 
        : 0;

      if (avgPosition >= 4 && avgPosition <= 15 && stats.impressions > 500) {
        const metrics = {
          clicks: stats.clicks,
          impressions: stats.impressions,
          ctr: avgCtrQuery,
          position: avgPosition
        };

        const { impactScore, impact } = computeImpactScore(metrics, 'query', avgCtr);

        queryOpportunities.push({
          site_id: siteId,
          type: 'query',
          item: query,
          reason: `Position ${avgPosition.toFixed(1)} with ${stats.impressions.toLocaleString()} impressions. Close to page 1!`,
          action: 'Optimize title tag and meta description. Add fresh content and internal links.',
          impact: impact,
          status: 'pending',
          metrics: {
            ...metrics,
            impactScore: impactScore
          }
        });
      }
    }

    // Find page opportunities: CTR < site average
    const pageOpportunities = [];
    const pageAggregates = {};

    pageData.forEach(row => {
      if (!pageAggregates[row.url]) {
        pageAggregates[row.url] = {
          clicks: 0,
          impressions: 0,
          positions: [],
          ctrs: []
        };
      }
      pageAggregates[row.url].clicks += row.clicks || 0;
      pageAggregates[row.url].impressions += row.impressions || 0;
      if (row.position) pageAggregates[row.url].positions.push(row.position);
      if (row.ctr) pageAggregates[row.url].ctrs.push(row.ctr);
    });

    for (const [url, stats] of Object.entries(pageAggregates)) {
      const avgCtrPage = stats.ctrs.length > 0 
        ? stats.ctrs.reduce((a, b) => a + b, 0) / stats.ctrs.length 
        : 0;
      const avgPosition = stats.positions.length > 0 
        ? stats.positions.reduce((a, b) => a + b, 0) / stats.positions.length 
        : 0;

      if (avgCtrPage < avgCtr && stats.clicks > 100) {
        const metrics = {
          clicks: stats.clicks,
          impressions: stats.impressions,
          ctr: avgCtrPage,
          position: avgPosition
        };

        const { impactScore, impact } = computeImpactScore(metrics, 'page', avgCtr);

        const ctrDiff = ((avgCtr - avgCtrPage) / avgCtr * 100).toFixed(0);
        pageOpportunities.push({
          site_id: siteId,
          type: 'page',
          item: url,
          reason: `CTR ${(avgCtrPage * 100).toFixed(1)}% is ${ctrDiff}% below site average. Improve click appeal.`,
          action: 'Rewrite title tag with emotional triggers. Add rich snippets and compelling meta description.',
          impact: impact,
          status: 'pending',
          metrics: {
            ...metrics,
            impactScore: impactScore
          }
        });
      }
    }

    // Sort by impact score (descending) and limit to top opportunities
    const allOpportunities = [...queryOpportunities, ...pageOpportunities]
      .sort((a, b) => (b.metrics.impactScore || 0) - (a.metrics.impactScore || 0))
      .slice(0, 20); // Limit to top 20

    // Insert new opportunities
    for (const opp of allOpportunities) {
      await base44.entities.Opportunity.create(opp);
    }

  } catch (error) {
    console.error('Error recalculating opportunities:', error);
  }
}