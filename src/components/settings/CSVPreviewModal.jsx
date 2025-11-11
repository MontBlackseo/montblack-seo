import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { FileText, Search, Upload, Loader2, CheckCircle2 } from 'lucide-react';

export default function CSVPreviewModal({ isOpen, onClose, previewData, onConfirm, isImporting }) {
  const [columnMapping, setColumnMapping] = useState(previewData?.columnMapping || {});

  if (!previewData) return null;

  const { detectedType, headers, previewRows, totalRows } = previewData;

  const availableColumns = ['date', 'url_or_query', 'clicks', 'impressions', 'ctr', 'position', 'ignore'];

  const handleMappingChange = (headerIndex, newMapping) => {
    setColumnMapping(prev => ({
      ...prev,
      [headerIndex]: newMapping
    }));
  };

  const handleConfirm = () => {
    onConfirm(columnMapping);
  };

  const getColumnLabel = (mapping) => {
    const labels = {
      date: 'Date',
      url_or_query: detectedType === 'page' ? 'Page URL' : 'Query',
      clicks: 'Clicks',
      impressions: 'Impressions',
      ctr: 'CTR',
      position: 'Position',
      ignore: 'Ignore'
    };
    return labels[mapping] || mapping;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 text-2xl">
            <FileText className="w-6 h-6 text-indigo-600" />
            CSV Import Preview
          </DialogTitle>
          <DialogDescription className="space-y-2 pt-2">
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-600">Detected Type:</span>
              <Badge className={detectedType === 'page' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}>
                {detectedType === 'page' ? <FileText className="w-3 h-3 mr-1" /> : <Search className="w-3 h-3 mr-1" />}
                {detectedType === 'page' ? 'Pages' : 'Queries'}
              </Badge>
              <span className="text-sm text-slate-600">•</span>
              <span className="text-sm text-slate-600">Total Rows:</span>
              <Badge variant="outline" className="bg-slate-100 text-slate-700">
                {totalRows} rows
              </Badge>
            </div>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div>
            <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              Column Mapping
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
              {headers.map((header, idx) => (
                <div key={idx} className="space-y-2">
                  <Label className="text-xs text-slate-600 font-medium">
                    CSV Column: <span className="text-slate-900">{header}</span>
                  </Label>
                  <Select 
                    value={columnMapping[idx] || 'ignore'} 
                    onValueChange={(value) => handleMappingChange(idx, value)}
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {availableColumns.map(col => (
                        <SelectItem key={col} value={col}>
                          {getColumnLabel(col)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 mb-3">Preview (First 10 Rows)</h3>
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50">
                      <TableHead className="font-semibold text-slate-700">#</TableHead>
                      {headers.map((header, idx) => (
                        <TableHead key={idx} className="font-semibold text-slate-700">
                          <div className="space-y-1">
                            <div>{header}</div>
                            <Badge 
                              variant="outline" 
                              className="text-xs bg-white"
                            >
                              {getColumnLabel(columnMapping[idx] || 'ignore')}
                            </Badge>
                          </div>
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {previewRows.map((row, rowIdx) => (
                      <TableRow key={rowIdx} className="hover:bg-slate-50">
                        <TableCell className="font-medium text-slate-500">{rowIdx + 1}</TableCell>
                        {row.map((cell, cellIdx) => (
                          <TableCell 
                            key={cellIdx}
                            className={columnMapping[cellIdx] === 'ignore' ? 'text-slate-400' : 'text-slate-900'}
                          >
                            {cell}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Showing first 10 of {totalRows} total rows
            </p>
          </div>
        </div>

        <DialogFooter className="border-t border-slate-200 pt-4">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isImporting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isImporting}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
          >
            {isImporting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Importing...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Confirm & Import
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}