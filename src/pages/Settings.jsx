import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Settings as SettingsIcon, Database, Key, Globe, CheckCircle, AlertCircle, Upload, Loader2, Eye, RefreshCw } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import CSVPreviewModal from "@/components/settings/CSVPreviewModal";

export default function Settings() {
  const [dataMode, setDataMode] = useState("mock");
  const [selectedSite, setSelectedSite] = useState("");
  const [openaiKey, setOpenaiKey] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewData, setPreviewData] = useState(null);

  const { data: sites, isLoading: sitesLoading } = useQuery({
    queryKey: ['sites'],
    queryFn: () => base44.entities.Site.list(),
    initialData: [],
  });

  useEffect(() => {
    const mode = localStorage.getItem("montblack_data_mode") || "mock";
    setDataMode(mode);

    const savedSite = localStorage.getItem("montblack_selected_site");
    if (savedSite) {
      setSelectedSite(savedSite);
    } else if (sites.length > 0) {
      setSelectedSite(sites[0].id);
    }

    setOpenaiKey(localStorage.getItem("montblack_openai_key") || "");
    setGeminiKey(localStorage.getItem("montblack_gemini_key") || "");
  }, [sites]);

  const handleSaveSettings = () => {
    setIsSaving(true);

    localStorage.setItem("montblack_data_mode", dataMode);
    localStorage.setItem("montblack_selected_site", selectedSite);
    localStorage.setItem("montblack_openai_key", openaiKey);
    localStorage.setItem("montblack_gemini_key", geminiKey);

    setTimeout(() => {
      setIsSaving(false);
      toast.success("Configuración guardada correctamente ✅");
      window.location.reload();
    }, 500);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setCsvFile(file);
    }
  };

  const parseCSVForPreview = async (csvText) => {
    const lines = csvText.trim().split('\n').filter(line => line.trim());
    
    if (lines.length < 2) {
      throw new Error('CSV file is empty or invalid');
    }

    const firstLine = lines[0];
    const separator = firstLine.includes(';') ? ';' : ',';

    const headers = firstLine.split(separator).map(h => h.trim().replace(/"/g, ''));
    
    const hasPage = headers.some(h => h.toLowerCase().includes('page') || h.toLowerCase().includes('url') || h.toLowerCase().includes('top pages'));
    const hasQuery = headers.some(h => h.toLowerCase().includes('query') || h.toLowerCase().includes('top queries'));
    
    if (!hasPage && !hasQuery) {
      throw new Error('CSV must contain either "Page" or "Query" column');
    }

    const detectedType = hasPage ? 'page' : 'query';

    const columnMapping = {};
    headers.forEach((header, idx) => {
      const lowerHeader = header.toLowerCase();
      if (lowerHeader.includes('date')) {
        columnMapping[idx] = 'date';
      } else if (lowerHeader.includes('page') || lowerHeader.includes('url')) {
        columnMapping[idx] = 'url_or_query';
      } else if (lowerHeader.includes('query')) {
        columnMapping[idx] = 'url_or_query';
      } else if (lowerHeader.includes('click')) {
        columnMapping[idx] = 'clicks';
      } else if (lowerHeader.includes('impression')) {
        columnMapping[idx] = 'impressions';
      } else if (lowerHeader.includes('ctr')) {
        columnMapping[idx] = 'ctr';
      } else if (lowerHeader.includes('position')) {
        columnMapping[idx] = 'position';
      } else {
        columnMapping[idx] = 'ignore';
      }
    });

    const previewRows = [];
    for (let i = 1; i < Math.min(11, lines.length); i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const values = [];
      let current = '';
      let inQuotes = false;
      
      for (let j = 0; j < line.length; j++) {
        const char = line[j];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === separator && !inQuotes) {
          values.push(current.trim().replace(/"/g, ''));
          current = '';
        } else {
          current += char;
        }
      }
      values.push(current.trim().replace(/"/g, ''));

      if (values[0] && values[0].toLowerCase() === 'date') continue;

      previewRows.push(values);
    }

    return {
      detectedType,
      headers,
      previewRows,
      totalRows: lines.length - 1,
      columnMapping,
      separator
    };
  };

  const handlePreviewCSV = async () => {
    if (!csvFile) {
      toast.error("Por favor selecciona un archivo CSV");
      return;
    }

    if (!selectedSite) {
      toast.error("Por favor selecciona un sitio primero");
      return;
    }

    try {
      const csvText = await csvFile.text();
      const preview = await parseCSVForPreview(csvText);
      setPreviewData({ ...preview, csvText });
      setShowPreview(true);
    } catch (error) {
      toast.error(`Error al leer CSV: ${error.message}`);
    }
  };

  const handleConfirmImport = async (columnMapping) => {
    setIsUploading(true);

    try {
      const result = await base44.functions.gsc_import({
        csvText: previewData.csvText,
        siteId: selectedSite,
        columnMapping: columnMapping,
        separator: previewData.separator
      });

      if (result.error) {
        toast.error(`Error: ${result.error}`);
      } else {
        const summaryParts = [
          `✅ Datos importados correctamente!`,
          `📊 ${result.dataType === 'page' ? 'Pages' : 'Queries'} data`,
          `➕ ${result.rowsInserted} insertadas`,
          `♻️ ${result.rowsUpdated} actualizadas`,
          `⏭️ ${result.rowsSkipped} omitidas`,
          `🎯 Quick Wins recalculadas`
        ];
        toast.success(summaryParts.join('\n'));
        
        setCsvFile(null);
        setShowPreview(false);
        setPreviewData(null);
        const fileInput = document.getElementById('csv-upload');
        if (fileInput) fileInput.value = '';
        
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      }
    } catch (error) {
      toast.error(`Error al importar: ${error.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSyncFromGSC = async () => {
    if (!selectedSite) {
      toast.error("Por favor selecciona un sitio primero");
      return;
    }

    setIsSyncing(true);

    try {
      const result = await base44.functions.syncFromGSC({ siteId: selectedSite });

      if (result.ok) {
        toast.info(`ℹ️ ${result.message}`);
      } else {
        toast.error(`Error: ${result.error}`);
      }
    } catch (error) {
      toast.error(`Error al sincronizar: ${error.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <SettingsIcon className="w-8 h-8 text-slate-600" />
            Settings
          </h1>
          <p className="text-slate-600 mt-1">Configure your Montblack SEO preferences</p>
        </div>

        <Card className="shadow-lg border-slate-200">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Database className="w-5 h-5 text-blue-600" />
              Data Mode
            </CardTitle>
            <CardDescription>
              Toggle between mock data for testing and real API connections
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  dataMode === 'mock' ? 'bg-amber-100' : 'bg-green-100'
                }`}>
                  {dataMode === 'mock' ? (
                    <AlertCircle className="w-6 h-6 text-amber-600" />
                  ) : (
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  )}
                </div>
                <div>
                  <p className="font-medium text-slate-900">
                    {dataMode === 'mock' ? 'Mock Mode' : 'Real Mode'}
                  </p>
                  <p className="text-sm text-slate-600">
                    {dataMode === 'mock' 
                      ? 'Using simulated data for testing' 
                      : 'Connected to real APIs'
                    }
                  </p>
                </div>
              </div>
              <Switch
                checked={dataMode === 'real'}
                onCheckedChange={(checked) => setDataMode(checked ? 'real' : 'mock')}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg border-slate-200">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Globe className="w-5 h-5 text-purple-600" />
              Connected Site
            </CardTitle>
            <CardDescription>
              Select which site to analyze
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="site">Active Site</Label>
                <Select value={selectedSite} onValueChange={setSelectedSite}>
                  <SelectTrigger id="site" className="mt-2">
                    <SelectValue placeholder="Select a site" />
                  </SelectTrigger>
                  <SelectContent>
                    {sites.map((site) => (
                      <SelectItem key={site.id} value={site.id}>
                        {site.domain}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {selectedSite && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <span className="font-medium">Domain:</span> {sites.find(s => s.id === selectedSite)?.domain}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg border-slate-200 border-green-300">
          <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-green-50 to-blue-50">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-green-600" />
              Sync from Search Console (API)
            </CardTitle>
            <CardDescription>
              Direct API integration with Google Search Console (requires OAuth)
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-4">
              {dataMode === 'mock' && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="text-sm text-amber-800">
                    ⚠️ API sync is only available in <strong>Real Mode</strong>. Switch to Real Mode to enable this feature.
                  </p>
                </div>
              )}
              
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-semibold text-sm text-blue-900 mb-2">🔐 OAuth Integration (Coming Soon)</h4>
                <ul className="text-xs text-blue-800 space-y-1 list-disc list-inside">
                  <li>One-click authorization with Google</li>
                  <li>Automatic daily sync of GSC data</li>
                  <li>No manual CSV exports needed</li>
                  <li>Real-time data updates</li>
                  <li>Secure token-based authentication</li>
                </ul>
              </div>

              <Button
                onClick={handleSyncFromGSC}
                disabled={dataMode === 'mock' || !selectedSite || isSyncing}
                size="lg"
                className="w-full bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 shadow-lg disabled:opacity-50"
              >
                {isSyncing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Syncing...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Sync Now
                  </>
                )}
              </Button>

              {dataMode === 'real' && (
                <p className="text-xs text-slate-500 text-center">
                  For now, use CSV import below. OAuth integration coming soon!
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg border-slate-200 border-indigo-300">
          <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-purple-50">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Upload className="w-5 h-5 text-indigo-600" />
              Import Search Console CSV
            </CardTitle>
            <CardDescription>
              Upload CSV data from Google Search Console (Pages or Queries)
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg mb-4">
                <h4 className="font-semibold text-sm text-blue-900 mb-2">💡 Pro Tips:</h4>
                <ul className="text-xs text-blue-800 space-y-1 list-disc list-inside">
                  <li>Export data from Google Search Console → Performance → Export</li>
                  <li>Supports both comma (,) and semicolon (;) separators</li>
                  <li>Works with Excel CSV exports</li>
                  <li>Preview and adjust column mapping before importing</li>
                  <li>Duplicate rows are automatically updated (UPSERT)</li>
                  <li>After import, Quick Wins are automatically recalculated!</li>
                </ul>
              </div>
              
              <div>
                <Label htmlFor="csv-upload">CSV File</Label>
                <Input
                  id="csv-upload"
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="mt-2"
                  disabled={isUploading}
                />
                <p className="text-xs text-slate-500 mt-2">
                  The CSV should contain columns: Date, Page/Query, Clicks, Impressions, CTR, Position
                </p>
              </div>
              
              {csvFile && (
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
                  <p className="text-sm text-indigo-800">
                    <span className="font-medium">📄 Selected file:</span> {csvFile.name} ({(csvFile.size / 1024).toFixed(2)} KB)
                  </p>
                </div>
              )}
              
              <Button
                onClick={handlePreviewCSV}
                disabled={!csvFile || !selectedSite}
                size="lg"
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 shadow-lg"
              >
                <Eye className="w-4 h-4 mr-2" />
                Preview & Import
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg border-slate-200">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Key className="w-5 h-5 text-green-600" />
              API Keys
            </CardTitle>
            <CardDescription>
              Configure your AI model API keys (required for real mode)
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            <div>
              <Label htmlFor="openai">OpenAI API Key</Label>
              <Input
                id="openai"
                type="password"
                placeholder="sk-..."
                value={openaiKey}
                onChange={(e) => setOpenaiKey(e.target.value)}
                className="mt-2"
              />
              <p className="text-xs text-slate-500 mt-1">
                For GPT-4o model access
              </p>
            </div>

            <div>
              <Label htmlFor="gemini">Gemini API Key</Label>
              <Input
                id="gemini"
                type="password"
                placeholder="AI..."
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                className="mt-2"
              />
              <p className="text-xs text-slate-500 mt-1">
                For Gemini 1.5 model access
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg border-slate-200">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-lg font-semibold">System Status</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <span className="text-sm font-medium text-slate-700">Data Mode</span>
                <Badge 
                  variant="outline" 
                  className={dataMode === 'mock' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-green-50 text-green-700 border-green-200'}
                >
                  {dataMode.toUpperCase()}
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <span className="text-sm font-medium text-slate-700">AI Model</span>
                <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                  GPT-4o
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <span className="text-sm font-medium text-slate-700">OpenAI Key</span>
                <Badge 
                  variant="outline" 
                  className={openaiKey ? 'bg-green-50 text-green-700 border-green-200' : 'bg-slate-100 text-slate-600 border-slate-200'}
                >
                  {openaiKey ? 'Configured' : 'Not Set'}
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <span className="text-sm font-medium text-slate-700">Gemini Key</span>
                <Badge 
                  variant="outline" 
                  className={geminiKey ? 'bg-green-50 text-green-700 border-green-200' : 'bg-slate-100 text-slate-600 border-slate-200'}
                >
                  {geminiKey ? 'Configured' : 'Not Set'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button
            onClick={handleSaveSettings}
            disabled={isSaving}
            size="lg"
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg"
          >
            {isSaving ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </div>

      <CSVPreviewModal
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
        previewData={previewData}
        onConfirm={handleConfirmImport}
        isImporting={isUploading}
      />
    </div>
  );
}