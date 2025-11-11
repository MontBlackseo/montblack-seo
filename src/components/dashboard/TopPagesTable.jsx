import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { FileText } from 'lucide-react';

export default function TopPagesTable({ pages }) {
  return (
    <Card className="shadow-lg border-slate-200">
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <FileText className="w-5 h-5 text-purple-600" />
          Top Pages
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="font-semibold">Page</TableHead>
              <TableHead className="font-semibold text-right">Clicks</TableHead>
              <TableHead className="font-semibold text-right">CTR</TableHead>
              <TableHead className="font-semibold text-right">Position</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pages.map((page, idx) => (
              <TableRow key={idx} className="hover:bg-slate-50 transition-colors">
                <TableCell className="font-medium text-slate-900 max-w-xs truncate">
                  {page.url.replace('https://example.com', '')}
                </TableCell>
                <TableCell className="text-right">{page.clicks.toLocaleString()}</TableCell>
                <TableCell className="text-right">
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    {(page.ctr * 100).toFixed(1)}%
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                    {page.position.toFixed(1)}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}